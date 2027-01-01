# Slice Inspector

Slice Inspector uses [srcSlice](https://github.com/srcML/srcSlice) to compute forward static program slices
from files within the active workspace or currently open in the Visual Studio Code editor. The resulting
slices are parsed and visualized directly within the editor, allowing developers to inspect how selected
program elements influence other parts of the code. Slice Inspector supports the simultaneous visualization
of up to five slices and provides basic navigation controls for switching between and inspecting active slices.

## Install Dependencies
This is a srcML tool extension built using npm and node, ensure you have the following installed

- [Node & NPM](https://docs.npmjs.com/downloading-and-installing-node-js-and-npm)
- [srcML](https://www.srcml.org/#download)
- [srcSlice](https://github.com/srcML/srcSlice/tree/develop?tab=readme-ov-file#srcslice)

## Compile Extension
If you have npm, srcML, and srcSlice installed on your system do the following
```console
# Install project dependencies
npm install

# Package the extension into a .vsix file
npx @vscode/vsce package

# Install the generated .vsix file
code --install-extension VSIX_FILE
```

## Keyboard Shortcuts

On macOS, use <kbd>Cmd</kbd> wherever <kbd>Ctrl</kbd> is shown.

### Slicing

| Action | Description | Shortcut |
| --- | --- | --- |
| Slice Workspace | Slice the entire workspace | <kbd>Ctrl</kbd> + <kbd>Alt</kbd> + <kbd>A</kbd> |
| Slice Editors | Slice only the open editor tabs | <kbd>Ctrl</kbd> + <kbd>Alt</kbd> + <kbd>E</kbd> |

### Finding and Hiding

| Action | Shortcut |
| --- | --- |
| Find Slice | <kbd>Ctrl</kbd> + <kbd>Alt</kbd> + <kbd>F</kbd> |
| Hide Slice | <kbd>Ctrl</kbd> + <kbd>Alt</kbd> + <kbd>H</kbd> |
| Find Multiple Slices^ | <kbd>Ctrl</kbd> + <kbd>Shift</kbd> + <kbd>Alt</kbd> + <kbd>F</kbd> |
| Hide Multiple Slices^ | <kbd>Ctrl</kbd> + <kbd>Shift</kbd> + <kbd>Alt</kbd> + <kbd>H</kbd> |

Actions with `^` are performed against a highlighted selection.

### View

| Action | Shortcut |
| --- | --- |
| Refresh Visuals | <kbd>Ctrl</kbd> + <kbd>Shift</kbd> + <kbd>R</kbd> |
| Show Selected Only | <kbd>Ctrl</kbd> + <kbd>Alt</kbd> + <kbd>K</kbd> |
| Show All Entries | <kbd>Ctrl</kbd> + <kbd>Alt</kbd> + <kbd>L</kbd> |

## Test Suite

Tests use [Mocha](https://mochajs.org/) with VS Code's official test runner (`@vscode/test-cli`), so they run inside a real VS Code instance with access to the extension API.

### Running the tests

```console
npm install
npm test
```

The project is compiled first. The initial run also downloads a copy of VS Code into `.vscode-test/`, so it needs an internet connection.

### Writing tests

Add files ending in `.test.ts` under `src/test/`. They compile to `out/test/`, where the runner picks them up (see `.vscode-test.mjs`).

```typescript
import * as assert from 'assert';

suite('My Feature', () => {
    test('does the expected thing', () => {
        assert.strictEqual(1 + 1, 2);
    });
});
```