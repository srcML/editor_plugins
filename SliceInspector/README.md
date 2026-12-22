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
```bash
# Install project dependencies
npm install

# Package the extension into a .vsix file
npx @vscode/vsce package

# Install the generated .vsix file
code --install-extension VSIX_FILE
```

## Keyboard Bindings
```
Refresh Visuals
    Windows/Linux: Ctrl + Shift + R
    macOS: Cmd + Shift + R

Find Slice
    Windows/Linux: Ctrl + Alt + F
    macOS: Cmd + Alt + F

Hide Slice
    Windows/Linux: Ctrl + Alt + H
    macOS: Cmd + Alt + H

Find Multiple Slice
    Windows/Linux: Ctrl + Shift + Alt + F
    macOS: Cmd + Shift + Alt + F

Hide Multiple Slice
    Windows/Linux: Ctrl + Shift + Alt + H
    macOS: Cmd + Shift + Alt + H

Filter Only Selected
    Windows/Linux: Ctrl + Alt + K
    macOS: Cmd + Alt + K

Show All Entries
    Windows/Linux: Ctrl + Alt + L
    macOS: Cmd + Alt + L

Get Editor Slices (Slice only from active editors/tabs)
    Windows/Linux: Ctrl + Alt + E
    macOS: Cmd + Alt + E

Get All Slices (Slice the entire workspace)
    Windows/Linux: Ctrl + Alt + A
    macOS: Cmd + Alt + A
```
