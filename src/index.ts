#!/usr/bin/env node

import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ErrorCode,
  ListToolsRequestSchema,
  McpError,
  ServerResult,
  CallToolRequest,
} from "@modelcontextprotocol/sdk/types.js";
import { FileHandler } from "./services/FileHandler.js";
import {
  UpdateScriptCommand,
  UpdateScriptConfig,
} from "./types.js";
import { execSync } from "child_process";
import { resolve, join } from "path";
import fs from "fs";
import { pathToFileURL } from "url";
import { 
  memoryBankTool, 
  generateMemoryBank,
  metricsAnalyzerTool,
  analyzeMetrics,
  diagramGeneratorTool,
  createVisualDiagram,
  dependencyAnalyzerTool,
  analyzeDependencies,
} from "./mcp-tools.js";

// Use types to fix Node process and console references
declare global {
  namespace NodeJS {
    interface ProcessEnv {
      UPDATE_SCRIPT_ROOT?: string;
      HOME?: string;
      USERPROFILE?: string;
    }
  }
}

const DEFAULT_CONFIG: Partial<UpdateScriptConfig> = {
  rootDir: process.env.UPDATE_SCRIPT_ROOT || `${process.env.HOME || process.env.USERPROFILE}/.update-script`,
};

export const updateScriptTools = {
  run_update: {
    name: "run_update",
    description: "Run the update script in a specified directory",
    parameters: {
      type: "object",
      properties: {
        cwd: {
          type: "string",
          description: "Working directory to run the update in",
        },
      },
      required: ["cwd"],
    },
  },
  generate_memory_bank: memoryBankTool,
  list_updates: {
    name: "list_updates",
    description: "List all available updates",
    parameters: {
      type: "object",
      properties: {},
      required: [],
    },
  },
  watch_project: {
    name: "watch_project",
    description: "Watch a project directory for changes",
    parameters: {
      type: "object",
      properties: {
        cwd: {
          type: "string",
          description: "Directory to watch",
        },
        debounceMs: {
          type: "number",
          description: "Debounce time in milliseconds",
          default: 1000,
        },
      },
      required: ["cwd"],
    },
  },
  stop_watching: {
    name: "stop_watching",
    description: "Stop watching a project directory",
    parameters: {
      type: "object",
      properties: {
        cwd: {
          type: "string",
          description: "Directory to stop watching",
        },
      },
      required: ["cwd"],
    },
  },
  custom_template_js: {
    name: "custom_template_js",
    description: "Generate a custom JavaScript template",
    parameters: {
      type: "object",
      properties: {
        projectName: {
          type: "string",
          description: "Name of the project",
        },
        projectPath: {
          type: "string",
          description: "Path where the project will be created",
        },
      },
      required: ["projectName", "projectPath"],
    },
  },
  analyze_dependencies: dependencyAnalyzerTool,
  generate_metrics: metricsAnalyzerTool,
  create_visual_diagram: diagramGeneratorTool,
};

export class UpdateScriptServer {
  private server: Server;
  private fileHandler: FileHandler;

  constructor(config: Partial<UpdateScriptConfig> & { rootPath?: string } = {}) {
    const finalConfig = {
      ...config,
      rootDir: config.rootDir ?? config.rootPath ?? DEFAULT_CONFIG.rootDir,
    };
    this.fileHandler = new FileHandler(finalConfig);

    this.server = new Server(
      {
        name: "update-script",
        version: "0.1.0",
      },
      {
        capabilities: {
          tools: {
            run_update: updateScriptTools.run_update,
            generate_memory_bank: updateScriptTools.generate_memory_bank,
            list_updates: updateScriptTools.list_updates,
            watch_project: updateScriptTools.watch_project,
            stop_watching: updateScriptTools.stop_watching,
            custom_template_js: updateScriptTools.custom_template_js,
            analyze_dependencies: updateScriptTools.analyze_dependencies,
            generate_metrics: updateScriptTools.generate_metrics,
            create_visual_diagram: updateScriptTools.create_visual_diagram,
          },
        },
      }
    );

    this.setupToolHandlers();

    this.server.onerror = (error: unknown) =>
      console.error("[MCP Error]", error);
    process.on("SIGINT", async () => {
      await this.server.close();
      process.exit(0);
    });
  }

  private requiredString(value: unknown, key: string): string {
    if (typeof value !== "string" || !value.trim()) {
      throw new McpError(ErrorCode.InvalidParams, `Missing or invalid ${key}`);
    }
    return value;
  }

  private setupToolHandlers() {
    this.server.setRequestHandler(ListToolsRequestSchema, async () => ({
      tools: [
        updateScriptTools.run_update,
        updateScriptTools.generate_memory_bank,
        updateScriptTools.list_updates,
        updateScriptTools.watch_project,
        updateScriptTools.stop_watching,
        updateScriptTools.custom_template_js,
        updateScriptTools.analyze_dependencies,
        updateScriptTools.generate_metrics,
        updateScriptTools.create_visual_diagram,
      ],
    }));

    this.server.setRequestHandler(
      CallToolRequestSchema,
      async (request: CallToolRequest): Promise<ServerResult> => {
        const { name, arguments: args } = request.params;

        if (!args || typeof args !== "object") {
          throw new McpError(ErrorCode.InvalidParams, "No arguments provided");
        }

        try {
          switch (name) {
            case "generate_memory_bank":
              return await generateMemoryBank(request);

            case "generate_metrics":
              return await analyzeMetrics(request);

            case "create_visual_diagram":
              return await createVisualDiagram(request);

            case "analyze_dependencies":
              return await analyzeDependencies(request);

            default: {
              let command: UpdateScriptCommand;

              switch (name) {
                case "list_updates": {
                  command = {
                    operation: "list_updates",
                  };
                  break;
                }

                case "run_update": {
                  command = {
                    operation: "run_update",
                    cwd: this.requiredString(args.cwd, "cwd"),
                  };
                  break;
                }

                case "watch_project": {
                  if (args.debounceMs !== undefined && typeof args.debounceMs !== "number") {
                    throw new McpError(ErrorCode.InvalidParams, "Invalid debounceMs");
                  }
                  command = {
                    operation: "watch_project",
                    cwd: this.requiredString(args.cwd, "cwd"),
                    debounceMs: args.debounceMs,
                  };
                  break;
                }

                case "stop_watching": {
                  command = {
                    operation: "stop_watching",
                    cwd: this.requiredString(args.cwd, "cwd"),
                  };
                  break;
                }

                case "custom_template_js": {
                  command = {
                    operation: "custom_template_js",
                    projectName: this.requiredString(args.projectName, "projectName"),
                    projectPath: this.requiredString(args.projectPath, "projectPath"),
                  };
                  break;
                }

                default:
                  throw new McpError(
                    ErrorCode.MethodNotFound,
                    `Unknown tool: ${name}`
                  );
              }

              const result = await this.fileHandler.handleCommand(command);

              if (!result.success) {
                throw new McpError(
                  ErrorCode.InternalError,
                  result.error || "Unknown error"
                );
              }

              return {
                content: [
                  {
                    type: "text",
                    text: result.content || "Operation completed successfully",
                  },
                ],
                isError: false,
              };
            }
          }
        } catch (error) {
          if (error instanceof McpError) {
            throw error;
          }

          console.error("[Tool Error]", error);
          throw new McpError(
            ErrorCode.InternalError,
            error instanceof Error
              ? error.message
              : "An unknown error occurred"
          );
        }
      }
    );
  }

  async run(): Promise<void> {
    // Use the StdioServerTransport for communication with Cursor
    const transport = new StdioServerTransport();
    await this.server.connect(transport);

    console.error("Update Script MCP server started");
  }
}

async function main() {
  try {
    // Parse command line arguments for configuration
    const args = process.argv.slice(2);
    const config: Partial<UpdateScriptConfig> = {};

    let i = 0;
    while (i < args.length) {
      const arg = args[i];
      if (arg === "--rootPath" && i + 1 < args.length) {
        config.rootDir = args[i + 1];
        i += 2;
      } else {
        // Skip unknown arguments
        i++;
      }
    }

    const server = new UpdateScriptServer(config);
    await server.run();
  } catch (error) {
    console.error("Failed to start Update Script MCP server:", error);
    process.exit(1);
  }
}

if (process.argv[1] && fs.existsSync(process.argv[1]) && pathToFileURL(fs.realpathSync(process.argv[1])).href === import.meta.url) {
  main().catch((error) => {
    console.error("Unhandled error:", error);
    process.exit(1);
  });
}
