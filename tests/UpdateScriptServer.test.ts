import { afterEach, beforeEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { UpdateScriptServer } from '../src/index.js';

describe('UpdateScriptServer', () => {
  let server: UpdateScriptServer;
  let root: string;
  const originalListeners = new Set(process.listeners('SIGINT'));

  beforeEach(() => {
    root = mkdtempSync(join(tmpdir(), 'update-script-test-'));
    server = new UpdateScriptServer({ rootPath: root });
  });

  afterEach(() => {
    for (const listener of process.listeners('SIGINT')) {
      if (!originalListeners.has(listener)) process.removeListener('SIGINT', listener);
    }
    rmSync(root, { recursive: true, force: true });
  });

  it('should instantiate without errors', () => {
    assert.ok(server instanceof UpdateScriptServer);
  });

  it('run connects the MCP server to stdio', async () => {
    const connect = Server.prototype.connect;
    let calls = 0;
    try {
      Server.prototype.connect = async transport => {
        assert.ok(transport instanceof StdioServerTransport);
        calls++;
      };
      assert.equal(await server.run(), undefined);
      assert.equal(calls, 1);
    } finally {
      Server.prototype.connect = connect;
    }
  });
});
