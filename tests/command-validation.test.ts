import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { 
  RunUpdateCommand, 
  WatchProjectCommand,
  AnalyzeDependenciesCommand,
  UpdateScriptOperation 
} from '../src/types.js';

describe('Command Validation', () => {
  // Test for RunUpdateCommand
  it('RunUpdateCommand should have correct structure', () => {
    const command: RunUpdateCommand = {
      operation: 'run_update',
      cwd: '/test/path'
    };
    
    assert.equal(command.operation, 'run_update');
    assert.equal(command.cwd, '/test/path');
  });

  // Test for WatchProjectCommand
  it('WatchProjectCommand should accept debounceMs', () => {
    const command: WatchProjectCommand = {
      operation: 'watch_project',
      cwd: '/test/path',
      debounceMs: 1000
    };
    
    assert.equal(command.operation, 'watch_project');
    assert.equal(command.cwd, '/test/path');
    assert.equal(command.debounceMs, 1000);
  });

  // Test for AnalyzeDependenciesCommand
  it('AnalyzeDependenciesCommand should accept various options', () => {
    const command: AnalyzeDependenciesCommand = {
      operation: 'analyze_dependencies',
      cwd: '/test/path',
      format: 'markdown',
      includeNodeModules: true,
      depth: 3
    };
    
    assert.equal(command.operation, 'analyze_dependencies');
    assert.equal(command.cwd, '/test/path');
    assert.equal(command.format, 'markdown');
    assert.equal(command.includeNodeModules, true);
    assert.equal(command.depth, 3);
  });

  // Test for operation type enforcement
  it('TypeScript should enforce operation type to be a valid operation', () => {
    // This test verifies at compile time that operations must be from the OPERATIONS constant
    // We're essentially just testing the TypeScript type system
    const validOperations: UpdateScriptOperation[] = [
      'run_update',
      'list_updates',
      'watch_project',
      'stop_watching',
      'custom_template_js',
      'analyze_dependencies',
      'generate_metrics',
      'create_visual_diagram'
    ];
    
    assert.equal(validOperations.length, 8);
    
    // We can't directly test invalid operations because TypeScript wouldn't compile,
    // but we can test that all operations are accounted for
    assert.ok(validOperations.includes('run_update'));
    assert.ok(validOperations.includes('list_updates'));
    assert.ok(validOperations.includes('watch_project'));
  });
});
