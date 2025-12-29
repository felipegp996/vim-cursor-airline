import * as assert from 'assert';
import { debounce } from '../utils/debounce';

suite('Debounce Utility', () => {
  test('debounce should delay function execution', (done) => {
    let callCount = 0;
    const increment = () => {
      callCount++;
    };

    const debouncedIncrement = debounce(increment, 50);

    debouncedIncrement();
    debouncedIncrement();
    debouncedIncrement();

    assert.strictEqual(callCount, 0, 'Function should not be called immediately');

    setTimeout(() => {
      assert.strictEqual(callCount, 1, 'Function should be called exactly once after delay');
      done();
    }, 100);
  });

  test('debounce should reset timer on consecutive calls', (done) => {
    let callCount = 0;
    const increment = () => {
      callCount++;
    };

    const debouncedIncrement = debounce(increment, 50);

    debouncedIncrement();

    setTimeout(() => {
      debouncedIncrement();
    }, 30);

    setTimeout(() => {
      assert.strictEqual(callCount, 0, 'Function should not be called yet (timer reset)');
    }, 60);

    setTimeout(() => {
      assert.strictEqual(callCount, 1, 'Function should be called after second delay');
      done();
    }, 100);
  });

  test('debounce should pass arguments to the function', (done) => {
    let receivedValue = 0;
    const setvalue = (value: number) => {
      receivedValue = value;
    };

    const debouncedSetValue = debounce(setvalue, 50);

    debouncedSetValue(42);

    setTimeout(() => {
      assert.strictEqual(receivedValue, 42, 'Function should receive the correct argument');
      done();
    }, 100);
  });
});
