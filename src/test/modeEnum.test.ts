import * as assert from 'assert';
import { Mode, modeToString, stringToMode } from '../config/modeEnum';

suite('Mode Enum', () => {
  test('Mode enum should have correct values', () => {
    assert.strictEqual(Mode.Normal, 0);
    assert.strictEqual(Mode.Insert, 1);
    assert.strictEqual(Mode.Visual, 2);
    assert.strictEqual(Mode.VisualBlock, 3);
    assert.strictEqual(Mode.VisualLine, 4);
    assert.strictEqual(Mode.Replace, 5);
  });

  test('modeToString should convert Mode enum to string', () => {
    assert.strictEqual(modeToString(Mode.Normal), 'Normal');
    assert.strictEqual(modeToString(Mode.Insert), 'Insert');
    assert.strictEqual(modeToString(Mode.Visual), 'Visual');
    assert.strictEqual(modeToString(Mode.VisualBlock), 'VisualBlock');
    assert.strictEqual(modeToString(Mode.VisualLine), 'VisualLine');
    assert.strictEqual(modeToString(Mode.Replace), 'Replace');
  });

  test('stringToMode should convert string to Mode enum', () => {
    assert.strictEqual(stringToMode('Normal'), Mode.Normal);
    assert.strictEqual(stringToMode('Insert'), Mode.Insert);
    assert.strictEqual(stringToMode('Visual'), Mode.Visual);
    assert.strictEqual(stringToMode('VisualBlock'), Mode.VisualBlock);
    assert.strictEqual(stringToMode('VisualLine'), Mode.VisualLine);
    assert.strictEqual(stringToMode('Replace'), Mode.Replace);
  });

  test('stringToMode should return undefined for invalid string', () => {
    assert.strictEqual(stringToMode('InvalidMode'), undefined);
    assert.strictEqual(stringToMode(''), undefined);
  });

  test('Mode conversion should be reversible', () => {
    const modes = [
      Mode.Normal,
      Mode.Insert,
      Mode.Visual,
      Mode.VisualBlock,
      Mode.VisualLine,
      Mode.Replace,
    ];

    modes.forEach((mode) => {
      const str = modeToString(mode);
      const converted = stringToMode(str);
      assert.strictEqual(converted, mode, `${mode} should convert back correctly`);
    });
  });
});
