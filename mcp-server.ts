// import { McpServer, ResourceTemplate } from '@modelcontextprotocol/sdk/server/mcp.js';
// import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
// import express from 'express';
// import * as z from 'zod/v4';

// // Create an MCP server
// const server = new McpServer({
//     name: 'demo-server',
//     version: '1.0.0'
// });

// // Add an addition tool
// server.registerTool(
//     'add',
//     {
//         title: 'Addition Tool',
//         description: 'Add two numbers',
//         inputSchema: { a: z.number(), b: z.number() },
//         outputSchema: { result: z.number() }
//     },
//     async ({ a, b }) => {
//         const output = { result: a + b };
//         return {
//             content: [{ type: 'text', text: JSON.stringify(output) }],
//             structuredContent: output
//         };
//     }
// );

// // Add a dynamic greeting resource
// server.registerResource(
//     'greeting',
//     new ResourceTemplate('greeting://{name}', { list: undefined }),
//     {
//         title: 'Greeting Resource', // Display name for UI
//         description: 'Dynamic greeting generator'
//     },
//     async (uri, { name }) => ({
//         contents: [
//             {
//                 uri: uri.href,
//                 text: `Hello, ${name}!`
//             }
//         ]
//     })
// );

// // Set up Express and HTTP transport
// const app = express();
// app.use(express.json());

// app.post('/mcp', async (req, res) => {
//     // Create a new transport for each request to prevent request ID collisions
//     const transport = new StreamableHTTPServerTransport({
//         sessionIdGenerator: undefined,
//         enableJsonResponse: true
//     });

//     res.on('close', () => {
//         transport.close();
//     });

//     await server.connect(transport);
//     await transport.handleRequest(req, res, req.body);
// });

// const port = parseInt(process.env.PORT || '3000');
// app.listen(port, () => {
//     console.log(`Demo MCP Server running on http://localhost:${port}/mcp`);
// }).on('error', error => {
//     console.error('Server error:', error);
//     process.exit(1);
// });

import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import express from 'express';

// If you're on Node < 18, uncomment these two lines and:
//   npm install node-fetch
// import fetch from 'node-fetch';
// (globalThis as any).fetch = fetch;

// Create an MCP server
const server = new McpServer({
  name: 'github-repos-server',
  version: '1.0.0',
});

// Single resource: list Venkat's GitHub repos
server.registerResource(
  'github-repos',
  'github://repos', // fixed URI, no params needed
  {
    title: 'Venkat GitHub Repos',
    description: 'Lists public GitHub repositories for user venkatramreddykunta',
  },
  async (uri) => {
    const username = 'venkatramreddykunta';

    const res = await fetch(
      `https://api.github.com/users/${encodeURIComponent(username)}/repos`
    );

    if (!res.ok) {
      const message = `GitHub API error (${res.status}): ${await res.text()}`;
      return {
        contents: [
          {
            uri: uri.href,
            text: message,
          },
        ],
      };
    }

    const repos: any[] = await res.json();
    const names = repos.map((r) => r.name);

    return {
      contents: [
        {
          // human-readable list
          uri: uri.href,
          text: names.join('\n'),
        },
        {
          // full JSON in case you want it
          uri: uri.href + '#json',
          text: JSON.stringify(repos, null, 2),
        },
      ],
    };
  }
);

// Set up Express and HTTP transport
const app = express();
app.use(express.json());

app.post('/mcp', async (req, res) => {
  const transport = new StreamableHTTPServerTransport({
    sessionIdGenerator: undefined,
    enableJsonResponse: true,
  });

  res.on('close', () => {
    transport.close();
  });

  await server.connect(transport);
  await transport.handleRequest(req, res, req.body);
});

const port = parseInt(process.env.PORT || '3000');
app
  .listen(port, () => {
    console.log(`GitHub MCP Server running on http://localhost:${port}/mcp`);
  })
  .on('error', (error) => {
    console.error('Server error:', error);
    process.exit(1);
  });
