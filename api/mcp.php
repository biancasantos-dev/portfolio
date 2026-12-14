<?php
/**
 * MCP Streamable HTTP Endpoint — biancasantos.dev.br/mcp
 * Implements read-only Model Context Protocol (JSON-RPC 2.0) discovery & tools.
 */

declare(strict_types=1);

header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Accept, MCP-Protocol-Version, Mcp-Session-Id');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    header('Content-Type: application/json; charset=UTF-8');
    $cardPath = dirname(__DIR__) . '/.well-known/mcp/server-card.json';
    if (is_file($cardPath)) {
        readfile($cardPath);
    } else {
        echo json_encode([
            'name' => 'biancasantos-portfolio-mcp',
            'version' => '1.0.0',
            'status' => 'ok',
        ], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    }
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    header('Content-Type: application/json; charset=UTF-8');
    echo json_encode(['error' => 'Method Not Allowed']);
    exit;
}

header('Content-Type: application/json; charset=UTF-8');

$rawBody = file_get_contents('php://input');
$request = json_decode($rawBody ?: '', true);

if (!is_array($request) || ($request['jsonrpc'] ?? '') !== '2.0' || !isset($request['method'])) {
    http_response_code(400);
    echo json_encode([
        'jsonrpc' => '2.0',
        'id' => $request['id'] ?? null,
        'error' => ['code' => -32600, 'message' => 'Invalid JSON-RPC 2.0 request'],
    ]);
    exit;
}

$method = (string) $request['method'];
$id = $request['id'] ?? null;
$params = is_array($request['params'] ?? null) ? $request['params'] : [];

// Notifications do not expect a JSON-RPC response body
if (!array_key_exists('id', $request)) {
    http_response_code(202);
    exit;
}

function mcpResult($id, $result): void
{
    echo json_encode([
        'jsonrpc' => '2.0',
        'id' => $id,
        'result' => $result,
    ], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function mcpError($id, int $code, string $message): void
{
    echo json_encode([
        'jsonrpc' => '2.0',
        'id' => $id,
        'error' => ['code' => $code, 'message' => $message],
    ], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

switch ($method) {
    case 'initialize':
        mcpResult($id, [
            'protocolVersion' => '2025-11-25',
            'capabilities' => [
                'tools' => ['listChanged' => false],
                'resources' => ['subscribe' => false, 'listChanged' => false],
            ],
            'serverInfo' => [
                'name' => 'biancasantos-portfolio-mcp',
                'title' => 'Bianca Santos — Portfólio MCP Server',
                'version' => '1.0.0',
            ],
        ]);
        break;

    case 'ping':
        mcpResult($id, (object) []);
        break;

    case 'tools/list':
        mcpResult($id, [
            'tools' => [
                [
                    'name' => 'listar_projetos',
                    'description' => 'Lista os projetos de Engenharia de Software, Desenvolvimento Web e UX/UI Design do portfólio de Bianca Santos, com filtro opcional por termo.',
                    'inputSchema' => [
                        'type' => 'object',
                        'properties' => [
                            'filtro' => [
                                'type' => 'string',
                                'description' => 'Termo opcional para filtrar projetos por título, categoria ou tecnologia.',
                            ],
                        ],
                        'additionalProperties' => false,
                    ],
                ],
                [
                    'name' => 'obter_perfil_profissional',
                    'description' => 'Retorna dados estruturados sobre Bianca Santos: formação acadêmica, competências técnicas, serviços oferecidos e canais de contato.',
                    'inputSchema' => [
                        'type' => 'object',
                        'properties' => (object) [],
                        'additionalProperties' => false,
                    ],
                ],
            ],
        ]);
        break;

    case 'tools/call':
        $toolName = (string) ($params['name'] ?? '');
        $args = is_array($params['arguments'] ?? null) ? $params['arguments'] : [];

        if ($toolName === 'listar_projetos') {
            $jsonPath = dirname(__DIR__) . '/data/projetos.json';
            $projetos = is_file($jsonPath) ? (json_decode((string) file_get_contents($jsonPath), true) ?: []) : [];
            $toLower = static fn(string $s): string => function_exists('mb_strtolower') ? mb_strtolower($s, 'UTF-8') : strtolower($s);
            $filtro = isset($args['filtro']) ? $toLower(trim((string) $args['filtro'])) : '';

            if ($filtro !== '') {
                $projetos = array_values(array_filter($projetos, static function (array $p) use ($filtro, $toLower): bool {
                    $haystack = $toLower(
                        implode(' ', [
                            $p['titulo'] ?? '',
                            $p['descricao'] ?? '',
                            $p['tecnologia'] ?? '',
                            $p['categoria'] ?? '',
                        ])
                    );
                    return strpos($haystack, $filtro) !== false;
                }));
            }

            mcpResult($id, [
                'content' => [
                    [
                        'type' => 'text',
                        'text' => json_encode(['total' => count($projetos), 'projetos' => $projetos], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PRETTY_PRINT),
                    ],
                ],
            ]);
        }

        if ($toolName === 'obter_perfil_profissional') {
            $perfil = [
                'nome' => 'Bianca Santos',
                'cargo' => 'Software Engineer & UX/UI Designer',
                'localizacao' => 'Salvador, Bahia, Brasil',
                'email' => 'biancasantos.dev@email.com',
                'url' => 'https://biancasantos.dev.br/',
                'formacao' => [
                    'Bacharelado em Engenharia de Software — UCSAL (em andamento)',
                    'Pós-Graduação em UX/UI Design',
                    'Graduação em Design',
                ],
                'servicos' => [
                    'Desenvolvimento Web Full Stack',
                    'Design de UI/UX & Prototipagem',
                    'Branding & Identidade Visual',
                    'Manutenção e Otimização Web',
                ],
                'perfis' => [
                    'github' => 'https://github.com/biancasantos-dev',
                    'linkedin' => 'https://www.linkedin.com/in/bianca-santos-408825123/',
                ],
            ];

            mcpResult($id, [
                'content' => [
                    [
                        'type' => 'text',
                        'text' => json_encode($perfil, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PRETTY_PRINT),
                    ],
                ],
            ]);
        }

        mcpError($id, -32602, "Unknown tool: {$toolName}");
        break;

    case 'resources/list':
        mcpResult($id, [
            'resources' => [
                [
                    'uri' => 'https://biancasantos.dev.br/llms.txt',
                    'name' => 'Resumo do Portfólio (llms.txt)',
                    'description' => 'Visão geral concisa em Markdown do portfólio de Bianca Santos.',
                    'mimeType' => 'text/plain',
                ],
                [
                    'uri' => 'https://biancasantos.dev.br/data/projetos.json',
                    'name' => 'Catálogo de Projetos (JSON)',
                    'description' => 'Lista estruturada dos projetos em destaque.',
                    'mimeType' => 'application/json',
                ],
            ],
        ]);
        break;

    case 'resources/read':
        $uri = (string) ($params['uri'] ?? '');
        if ($uri === 'https://biancasantos.dev.br/llms.txt') {
            $text = is_file(dirname(__DIR__) . '/llms.txt') ? (string) file_get_contents(dirname(__DIR__) . '/llms.txt') : '';
            mcpResult($id, [
                'contents' => [
                    ['uri' => $uri, 'mimeType' => 'text/plain', 'text' => $text],
                ],
            ]);
        }
        if ($uri === 'https://biancasantos.dev.br/data/projetos.json' || $uri === 'https://biancasantos.dev.br/projetos.json') {
            $text = is_file(dirname(__DIR__) . '/data/projetos.json') ? (string) file_get_contents(dirname(__DIR__) . '/data/projetos.json') : '[]';
            mcpResult($id, [
                'contents' => [
                    ['uri' => $uri, 'mimeType' => 'application/json', 'text' => $text],
                ],
            ]);
        }
        mcpError($id, -32602, "Unknown resource URI: {$uri}");
        break;

    default:
        mcpError($id, -32601, "Method not found: {$method}");
}
