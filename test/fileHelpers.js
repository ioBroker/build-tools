const { collectFiles, copyFolderRecursiveSync, deleteFoldersRecursive } = require('../build/index.js');
const assert = require('node:assert');
const { existsSync, mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join } = require('node:path');

// collectFiles: an exclusion works and the list of the caller stays unchanged
const patterns = ['../build/*.d.ts', '!../build/i18nConvert.d.ts'];
const files = collectFiles(patterns);
assert.deepStrictEqual(files, [{ name: 'index.d.ts', base: '../build' }]);
assert.deepStrictEqual(patterns, ['../build/*.d.ts', '!../build/i18nConvert.d.ts'], 'collectFiles changed its input');

const tmp = mkdtempSync(join(tmpdir(), 'build-tools-test-'));
try {
    // copyFolderRecursiveSync: the exclusions apply in sub folders too
    mkdirSync(join(tmp, 'src', 'sub'), { recursive: true });
    writeFileSync(join(tmp, 'src', 'a.js'), 'a');
    writeFileSync(join(tmp, 'src', 'a.js.map'), 'a');
    writeFileSync(join(tmp, 'src', 'sub', 'b.js'), 'b');
    writeFileSync(join(tmp, 'src', 'sub', 'b.js.map'), 'b');
    copyFolderRecursiveSync(join(tmp, 'src'), join(tmp, 'dest', 'deep'), ['.map']);
    assert(existsSync(join(tmp, 'dest', 'deep', 'a.js')));
    assert(existsSync(join(tmp, 'dest', 'deep', 'sub', 'b.js')));
    assert(!existsSync(join(tmp, 'dest', 'deep', 'a.js.map')));
    assert(!existsSync(join(tmp, 'dest', 'deep', 'sub', 'b.js.map')), 'exclusion ignored in sub folder');

    // deleteFoldersRecursive: a link to a folder is removed, but the folder it points to is kept
    mkdirSync(join(tmp, 'outside'));
    writeFileSync(join(tmp, 'outside', 'keep.txt'), 'keep');
    mkdirSync(join(tmp, 'clean', 'sub'), { recursive: true });
    writeFileSync(join(tmp, 'clean', 'sub', 'c.txt'), 'c');
    symlinkSync(join(tmp, 'outside'), join(tmp, 'clean', 'link'), 'junction');
    deleteFoldersRecursive(join(tmp, 'clean'));
    assert(existsSync(join(tmp, 'clean')));
    assert(!existsSync(join(tmp, 'clean', 'sub')));
    assert(!existsSync(join(tmp, 'clean', 'link')));
    assert(existsSync(join(tmp, 'outside', 'keep.txt')), 'deleteFoldersRecursive deleted files outside of the folder');
} finally {
    rmSync(tmp, { recursive: true, force: true });
}
