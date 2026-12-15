import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { 
  OPERATIONS, 
  UpdateScriptOperation,
  CommandResult
} from '../src/types.js';

describe('Types', () => {
  it('OPERATIONS should contain all expected operation types', () => {
    assert.ok(OPERATIONS.includes('run_update'));
    assert.ok(OPERATIONS.includes('list_updates'));
    assert.ok(OPERATIONS.includes('watch_project'));
    assert.ok(OPERATIONS.includes('stop_watching'));
    assert.ok(OPERATIONS.includes('custom_template_js'));
    assert.ok(OPERATIONS.includes('analyze_dependencies'));
    assert.ok(OPERATIONS.includes('generate_metrics'));
    assert.ok(OPERATIONS.includes('create_visual_diagram'));
    assert.ok(OPERATIONS.includes('generate_memory_bank'));
    assert.equal(OPERATIONS.length, 9);
  });

  it('CommandResult type can be instantiated with success and content', () => {
    const result: CommandResult = {
      success: true,
      content: 'Test content'
    };
    assert.equal(result.success, true);
    assert.equal(result.content, 'Test content');
    assert.equal(result.error, undefined);
  });

  it('CommandResult type can be instantiated with failure and error', () => {
    const result: CommandResult = {
      success: false,
      error: 'Test error'
    };
    assert.equal(result.success, false);
    assert.equal(result.error, 'Test error');
    assert.equal(result.content, undefined);
  });
});
