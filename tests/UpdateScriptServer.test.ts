/**
 * @jest-environment node
 */
import { jest } from '@jest/globals';
import { MockFileHandler } from './mocks/FileHandler.mock.js';

// Mock console methods to avoid cluttering test output
const originalConsoleError = console.error;
const originalConsoleLog = console.log;

beforeAll(() => {
  console.error = jest.fn();
  console.log = jest.fn();
});

afterAll(() => {
  console.error = originalConsoleError;
  console.log = originalConsoleLog;
});

// Mock process.exit to prevent tests from exiting
const mockExit = jest.spyOn(process, 'exit').mockImplementation((code) => {
  return undefined as never;
});

// Mock modules before importing
jest.unstable_mockModule('@modelcontextprotocol/sdk/server/index.js', () => ({
  Server: class MockServer {
    onerror: any;
    constructor() {
      this.onerror = null;
    }
    setRequestHandler() {}
    connect() {
      return Promise.resolve();
    }
    close() {
      return Promise.resolve();
    }
  },
}));

jest.unstable_mockModule('@modelcontextprotocol/sdk/server/stdio.js', () => ({
  StdioServerTransport: class MockStdioTransport {},
}));

// Mock the FileHandler
jest.unstable_mockModule('../src/services/FileHandler.js', () => ({
  FileHandler: jest.fn().mockImplementation(() => {
    return new MockFileHandler();
  }),
}));

const { UpdateScriptServer } = await import('../src/index.js');

describe('UpdateScriptServer', () => {
  let server: InstanceType<typeof UpdateScriptServer>;

  beforeEach(() => {
    // Clear all mocks before each test
    jest.clearAllMocks();
    
    // Create a new server instance
    server = new UpdateScriptServer({
      rootPath: '/test/path',
    });
  });

  afterEach(() => {
    // Trigger the SIGINT handler to clean up
    process.emit('SIGINT');
  });

  afterAll(() => {
    // Restore process.exit
    mockExit.mockRestore();
  });

  test('should instantiate without errors', () => {
    expect(server).toBeInstanceOf(UpdateScriptServer);
  });

  test('run method should not throw errors', async () => {
    await expect(server.run()).resolves.toBeUndefined();
  });
}); 