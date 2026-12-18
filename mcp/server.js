// Servidor MCP (stdio) que consume la API REST de proyectos.
// Requiere que la API esté en marcha (npm start). URL configurable con la variable API_URL.
// IMPORTANTE: en stdio, stdout es el canal del protocolo; los logs van siempre a stderr (console.error).

const fs = require('fs');
const path = require('path');
const { McpServer } = require('@modelcontextprotocol/sdk/server/mcp.js');
const { StdioServerTransport } = require('@modelcontextprotocol/sdk/server/stdio.js');
const z = require('zod');

const API_URL = (process.env.API_URL || 'http://localhost:3000/api/project').replace(/\/$/, '');

// Extensiones de imagen aceptadas por la API (mismas que ALLOWED_EXTENSIONS del controlador)
const MIME_BY_EXT = {
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.gif': 'image/gif',
    '.webp': 'image/webp'
};

// Llama a la API y devuelve { status, ok, body }; body es JSON si se puede, o Buffer + contentType si es una imagen
const callApi = async (route, options = {}) => {
    let response;
    try {
        response = await fetch(`${API_URL}${route}`, options);
    } catch (error) {
        throw new Error(`No se pudo conectar con la API en ${API_URL} (¿está arrancada con npm start?): ${error.message}`);
    }

    const contentType = response.headers.get('content-type') || '';
    if(contentType.startsWith('image/')){
        return { status: response.status, ok: response.ok, body: Buffer.from(await response.arrayBuffer()), contentType };
    }

    const text = await response.text();
    try {
        return { status: response.status, ok: response.ok, body: JSON.parse(text), contentType };
    } catch {
        return { status: response.status, ok: response.ok, body: text, contentType };
    }
};

// Convierte la respuesta de la API en el resultado de una herramienta MCP (isError si la API devolvió un fallo)
const toResult = ({ status, ok, body }) => ({
    isError: !ok,
    content: [{ type: 'text', text: JSON.stringify(ok ? body : { httpStatus: status, ...(typeof body === 'object' ? body : { body }) }, null, 2) }]
});

// Lee un archivo de imagen del disco y comprueba su extensión
const readImageFile = (filePath) => {
    const ext = path.extname(filePath).toLowerCase();
    if(!MIME_BY_EXT[ext]){
        throw new Error(`Extensión no permitida (${Object.keys(MIME_BY_EXT).join(', ')})`);
    }
    if(!fs.existsSync(filePath)){
        throw new Error(`No existe el archivo: ${filePath}`);
    }
    return new Blob([fs.readFileSync(filePath)], { type: MIME_BY_EXT[ext] });
};

const server = new McpServer({ name: 'proyectos-api', version: '1.0.0' });

server.registerTool('list_projects', {
    description: 'Lista todos los proyectos de la API.',
    annotations: { readOnlyHint: true }
}, async () => toResult(await callApi('/list')));

server.registerTool('get_project', {
    description: 'Obtiene un proyecto por su id.',
    inputSchema: { id: z.string().describe('Id (ObjectId) del proyecto') },
    annotations: { readOnlyHint: true }
}, async ({ id }) => toResult(await callApi(`/item/${encodeURIComponent(id)}`)));

server.registerTool('create_project', {
    description: 'Crea un proyecto. Opcionalmente se le asocia una imagen leída de una ruta local.',
    inputSchema: {
        name: z.string().min(1),
        description: z.string().min(1),
        state: z.string().optional().describe('Por defecto "In progress"'),
        imagePath: z.string().optional().describe('Ruta local de una imagen (png, jpg, jpeg, gif, webp)')
    }
}, async ({ name, description, state, imagePath }) => {
    if(!imagePath){
        return toResult(await callApi('/save', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name, description, ...(state && { state }) })
        }));
    }

    const form = new FormData();
    form.append('name', name);
    form.append('description', description);
    if(state) form.append('state', state);
    form.append('image', readImageFile(imagePath), path.basename(imagePath));
    return toResult(await callApi('/save', { method: 'POST', body: form }));
});

server.registerTool('update_project', {
    description: 'Actualiza campos de un proyecto existente (solo se envían los indicados).',
    inputSchema: {
        id: z.string().describe('Id (ObjectId) del proyecto'),
        name: z.string().min(1).optional(),
        description: z.string().min(1).optional(),
        state: z.string().min(1).optional()
    },
    annotations: { idempotentHint: true }
}, async ({ id, ...fields }) => toResult(await callApi('/update', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ _id: id, ...fields })
})));

server.registerTool('delete_project', {
    description: 'Elimina un proyecto por su id. Acción irreversible.',
    inputSchema: { id: z.string().describe('Id (ObjectId) del proyecto') },
    annotations: { destructiveHint: true }
}, async ({ id }) => toResult(await callApi(`/delete/${encodeURIComponent(id)}`, { method: 'DELETE' })));

server.registerTool('upload_project_image', {
    description: 'Sube una imagen local y la asocia a un proyecto (sustituye la anterior).',
    inputSchema: {
        id: z.string().describe('Id (ObjectId) del proyecto'),
        imagePath: z.string().describe('Ruta local de la imagen (png, jpg, jpeg, gif, webp)')
    }
}, async ({ id, imagePath }) => {
    const form = new FormData();
    form.append('file0', readImageFile(imagePath), path.basename(imagePath));
    return toResult(await callApi(`/upload/${encodeURIComponent(id)}`, { method: 'PUT', body: form }));
});

server.registerTool('get_project_image', {
    description: 'Devuelve la imagen de un proyecto (por id del proyecto).',
    inputSchema: { id: z.string().describe('Id (ObjectId) del proyecto') },
    annotations: { readOnlyHint: true }
}, async ({ id }) => {
    const res = await callApi(`/item/${encodeURIComponent(id)}/image`);
    if(!res.ok || !Buffer.isBuffer(res.body)){
        return toResult(res);
    }
    return { content: [{ type: 'image', data: res.body.toString('base64'), mimeType: res.contentType.split(';')[0] }] };
});

// Los errores inesperados (conexión, archivo inexistente...) los captura el SDK y los devuelve como isError
const main = async () => {
    await server.connect(new StdioServerTransport());
    console.error(`MCP proyectos-api listo (API: ${API_URL})`);
};

main().catch(error => {
    console.error('Error al arrancar el servidor MCP:', error);
    process.exit(1);
});
