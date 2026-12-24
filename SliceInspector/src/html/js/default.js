/**
SPDX-License-Identifier: GPL-3.0-only

@file default.js

@copyright Copyright (C) 2013-2024 srcML, LLC. (www.srcML.org)
*/

// Only one instance of this is allowed (cannot be acquired in multiple files)
export const vscode = typeof acquireVsCodeApi !== 'undefined' ? acquireVsCodeApi() : undefined;

/**
 * Send payload data to vscode api using postMessage
 * 
 * @param {JSON} data 
 */
export function SendMessage(data) {
    vscode?.postMessage(data);
}

function CheckDependencies() {
    return new Promise(resolve => {
        window.addEventListener('message', function handler({ data }) {
            if (data.command !== 'dependencies') { return; }
            window.removeEventListener('message', handler);
            resolve({ srcml: data.srcml, srcslice: data.srcslice });
        });
        SendMessage({ command: 'checkDependencies' });
    });
}
const byId = id => document.getElementById(id);

function showMissing(name, url) {
    const p = document.createElement('p');
    const icon = document.createElement('span');
    const a = document.createElement('a');

    icon.className = 'codicon codicon-warning';
    a.href = url;
    a.textContent = `Install ${name}`;

    p.className = 'missing-item';
    const text = document.createElement('span');
    text.append(`${name} was not found. `, a);
    p.append(icon, text);
    
    byId('missing-list').append(p);
}

async function refresh() {
    byId('loading').style.display = 'flex';
    byId('main-content').style.display = 'none';
    byId('missing-list').replaceChildren(); // clear old warnings

    const { srcml, srcslice } = await CheckDependencies();
    const ready = srcml && srcslice;

    if (!srcml) {    showMissing('srcML', 'https://www.srcml.org/#download');      }
    if (!srcslice) { showMissing('srcSlice', 'https://github.com/srcML/srcSlice'); }

    byId('ready').style.display = ready ? 'block' : 'none';
    byId('missing').style.display = ready ? 'none' : 'block';
    byId('loading').style.display = 'none';
    byId('main-content').style.display = 'block';
}

byId('refresh-action').addEventListener('click', refresh);
byId('sw-action').addEventListener('click', () => SendMessage({ command: 'sliceWorkspace' }));
byId('se-action').addEventListener('click', () => SendMessage({ command: 'sliceEditors' }));

await refresh();

window.addEventListener('message', ({ data }) => {
    const slicing = data.command === 'slicing';
    if (!slicing && data.command !== 'slicing-done') { return; }

    if (slicing) { byId('loading-title').textContent = 'Slicing'; }
    byId('loading').style.display = slicing ? 'flex' : 'none';
    byId('main-content').style.display = slicing ? 'none' : 'block';
});