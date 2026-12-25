/**
SPDX-License-Identifier: GPL-3.0-only

@file panel.ts

@copyright Copyright (C) 2013-2024 srcML, LLC. (www.srcML.org)
*/

import * as vscode from 'vscode';

import { srcML, srcSlice, fromFileTable } from '../utils/generate';
import { SliceProfile, SliceData } from '../utils/collections';
import { generateIdentifiers, sleep } from '../utils/utils';

import * as fs from "fs";
import * as path from "path";
import Visualizer from '../utils/components/visualize';
import ProfileWalker from '../utils/components/profileWalk';

import { execFile } from 'child_process';
async function checkDependencies(): Promise<[boolean, boolean]> {
  function runCheck(cmd: string): Promise<boolean> {
    return new Promise(resolve => {
      execFile(cmd, ['-h'], { timeout: 5000 }, error => resolve(!error));
    });
  }

  return Promise.all([runCheck('srcml'), runCheck('srcslice')]);
}

export interface SliceSearch {
    name: string,
    sline: [number, number] | null | undefined,
    file: string
};

/**
 * 
 * @param filePath source code file path
 * @param targets array of source file path strings
 * @returns whether slices could be obtained from a source code file and the srcSlice output file
 */
async function computeSlices( targets: Array<[string,string]> ): Promise<[boolean,string,string]> {
    // (tuple) files = [tmpFilePath, srcMLOutput]
    vscode.window.setStatusBarMessage('passing file into srcML');
    const [srcMLSuccess, files] = await srcML(targets); // tuple deconstruct

    // if srcML ran successfully attempt to run srcSlice
    if (srcMLSuccess) {
        const [tmpFilePath, srcMLOutput] = files;

        vscode.window.setStatusBarMessage(`srcML output → ${tmpFilePath}`);

        vscode.window.setStatusBarMessage('generating slices');
        const [srcSliceSuccess, sliceFile] = await srcSlice(srcMLOutput); // srcslice output file path
        if (srcSliceSuccess) {
            vscode.window.setStatusBarMessage('slices generated!');
            return [true, srcMLOutput, sliceFile];
        } else {
            vscode.window.setStatusBarMessage('Error occured with srcSlice');
            return [false, srcMLOutput, ""];
        }
    } else {
        vscode.window.showErrorMessage('Error occured with srcML');
        return [false, "", ""];
    }
}

async function showJsonError(file: string, content: string, err: SyntaxError) {
    const choice = await vscode.window.showErrorMessage(
        'Slice output is not valid JSON.',
        'Open File'
    );
    if (choice !== 'Open File') { return; }

    const doc = await vscode.workspace.openTextDocument(file);
    const match = err.message.match(/position (\d+)/);
    const offset = match
        ? Number(match[1])
        : err.message.includes('end of JSON') ? content.length : 0;
    const position = doc.positionAt(offset);

    await vscode.window.showTextDocument(doc, {
        selection: new vscode.Range(position, position),
    });
}

/**
 * Extracts Slice Profiles from srcSlice output file
 * @param srcSliceOutput srcSlice output file path
 * @returns Array of slice profiles extracted from srcSlice output file
 */
export async function readSliceOutput(srcSliceOutput:string): Promise<Array<SliceProfile>> {
    try {
        const fileContent = fs.readFileSync(srcSliceOutput, 'utf-8');
        
        let slices;
        try {
            slices = JSON.parse(fileContent);
        } catch (err) {
            console.error('[-] (readSliceOutput|JSON.parse)', err);
            void showJsonError(srcSliceOutput, fileContent, err as SyntaxError)
                .catch(e => console.error('[-] (showJsonError)', e));
            return [];
        }
        
        if (slices && typeof slices === 'object') {
            let profiles: Array<SliceProfile> = new Array<SliceProfile>();
            const sliceKeys = Object.keys(slices);

            const fileMap = new Map<string, Array<string>>();

            for (const sliceKey of sliceKeys) {
                const slice: SliceData = slices[sliceKey];
                const profile:SliceProfile = new SliceProfile(sliceKey, slice);
                
                await profile.setSlines();
                profiles.push(profile);

                const fileBase = path.basename(profile.getFile());

                if (!fileMap.has(fileBase)) {
                    fileMap.set(fileBase, []);
                }
                fileMap.get(fileBase)?.push(sliceKey);
            }

            // iterate over the group of sliceKeys values within the same base-file key
            for (const sliceKeys of fileMap.values()) {
                profiles = await generateIdentifiers(profiles, sliceKeys);
            }

            return profiles;
        } else {
            console.error('[-] Error occurred parsing JSON or JSON is not an object!');
            return [];
        }
    } catch (err) {
        console.error("[-] (readSliceOutput)", err);
        return [];
    }
}

// Responsible for adding content into the activity bar
export class SrcSlicePanel implements vscode.WebviewViewProvider {
    private slices: Array<SliceProfile> = new Array<SliceProfile>();

    private panel: vscode.WebviewView|undefined;
    private ctx: vscode.ExtensionContext;
    private panelActive: boolean = false;

    private panelReady!: () => void;
    public readonly ready = new Promise<void>(resolve => {
        this.panelReady = resolve;
    });

    private visualizer:Visualizer|undefined;
    private walker:ProfileWalker = new ProfileWalker();

    async resolveWebviewView(view: vscode.WebviewView) {
        // load default panel html
        this.panel = view;

        view.webview.options = {
            enableScripts: true
        };

        const baseDir = __dirname;
        const filePath = path.join(baseDir, "../../src/html/default.html");
        let fileContent = await fs.promises.readFile(filePath, "utf8");
        const scriptPath = vscode.Uri.file(
            path.join(this.ctx.extensionPath, 'src/html/js/default.js')
        );

        const scriptUri = this.panel.webview.asWebviewUri(scriptPath);
        fileContent = fileContent.replace("{{script_uri}}", scriptUri.toString());

        const codiconsUri = this.panel.webview.asWebviewUri(vscode.Uri.joinPath(
            this.ctx.extensionUri, 'node_modules', '@vscode', 'codicons', 'dist', 'codicon.css'
        ));
        fileContent = fileContent.replace('{{codicons_uri}}', codiconsUri.toString());

        view.webview.html = fileContent;

        // listen for signals from webview panel
        view.webview.onDidReceiveMessage(
            async (msg) => {
                if (msg.command) {
                    this.ParseCommand(msg);
                }
            },
            undefined
        );
        
        this.panelReady();
    };

    constructor(context: vscode.ExtensionContext) {
        this.ctx = context;
        this.visualizer = new Visualizer(context);

        // when an edit is detected, if the user computed slices
        // inform the user that the slices may need recomputed
        vscode.workspace.onDidChangeTextDocument(event => {
            console.log("[!] Detected edit in editor");
            this.SendEditNotify();
        });
    }

    async ParseCommand(data:any) {
        if (data.command === "highlight") {
            // find the SliceProfile provided by the data
            const sliceId:string = data.sliceId;
            const highLightColor:string = data.color;

            const slice:SliceProfile|undefined = this.slices.find(sp => {
                return sp.sliceId === sliceId;
            });
            if (!slice) { return; }

            this.UpdateWalker(slice);

            await this.visualizer?.CreateSliceMarkup(slice, highLightColor);
            await this.visualizer?.RenderBackgrounds();
        } else if (data.command === "rmHighlight") {
            const color:string = data.color;
            
            await this.visualizer?.RemoveSliceMarkup(color);
            await this.visualizer?.RenderBackgrounds();

            // remove profile from walker
            this.walker.popProfile(this.slices.find(s => s.sliceId === data.sliceId));
            if (this.walker.activeCount() > 0) { return; }

            // hide the walker visual in the webview panel
            this.panel?.webview.postMessage({
                command: 'hide-find'
            });
        } else if (data.command === "nextOccurrance") {
            this.walker?.nextOccurrance();
        } else if (data.command === "stepOver") {
            console.log("[*] Attempting to Step-Over");
            this.walker?.stepOver();
        } else if (data.command === "lastOccurrance") {
            this.walker?.lastOccurrance();
        } else if (data.command === "stepBackOver") {
            console.log("[*] Attempting to Step Back Over");
            this.walker?.stepBackOver();
        } else if (data.command === "hideLineFocus") {
            this.walker?.hideFocusLine();
        } else if (data.command === "refreshVisuals") {
            console.log("[*] Refreshing Visuals");
            await this.visualizer?.ResetVisuals();
            setTimeout(() => {this.visualizer?.CheckOverlaps();}, 200);
        } else if (data.command === "filter") {
            vscode.window.showInformationMessage(data.message);
        } else if (data.command === "listener-ready") {
            console.log("[+] Panel listener ready!");
            this.panelActive = true;
        } else if (data.command === "sliceWorkspace") {
            await vscode.commands.executeCommand('slice-inspector.getAllSlices');
        } else if (data.command === "sliceEditors") {
            await vscode.commands.executeCommand('slice-inspector.getEditorSlices');
        } else if (data.command === "checkDependencies") {
            const [srcml, srcslice] = await checkDependencies();
            this.panel?.webview.postMessage({ command: 'dependencies', srcml, srcslice });
        } else {
            console.error(`[-] Unknown Command: ${data.command}`);
        }
    }

    /**
     * Computes the slices between a list of given files
     * 
     * @param targets Array of file path strings
     */
    async ComputeSlices(targets: Array<[string, string]>) {
        this.panel?.webview.postMessage({ command: 'slicing' });

        try {
            const [result, , srcSliceOutput] = await computeSlices(targets);
            if (!result) { return; }

            vscode.window.setStatusBarMessage('parsing slices');
            this.slices = await readSliceOutput(srcSliceOutput);
            if (this.slices.length === 0) {
                vscode.window.showWarningMessage('No Slices were generated', 'Ok');
                return;
            }

            vscode.window.setStatusBarMessage('updating view');
            this.visualizer?.ResetPreviewer();
            this.visualizer?.ResetNotify();
            await this.UpdateView();
            vscode.window.setStatusBarMessage('view updated!');
        } catch (err) {
            const message = err instanceof Error ? err.message : String(err);
            vscode.window.showErrorMessage(`Slicing failed: ${message}`);
        } finally {
            this.panel?.webview.postMessage({ command: 'slicing-done' });
        }
    }

    /**
     * Reload highlights for active profiles
     * 
     * @returns 
     */
    async Reload() {
        if (!this.panel) {
            console.error("[-] (Reload) Webview Panel not defined");
            return;
        }

        // send signal to auto-select item
        this.panel.webview.postMessage({
            command: 'reload'
        });
    }

    /**
     * After slices are computed they are displayed in the primary bar
     * WebView after modifying a HTML file template
     * 
     * @returns 
     */
    async UpdateView() {
        if (!this.panel) { return; }

        // clear pre-existing highlight line decorations
        this.ClearHighlights();

        // sort the slices by identifier strings
        this.slices = this.slices.sort((a, b) => {
            return a.identifier.localeCompare(b.identifier);
        });

        // sort slices by line:def
        this.slices = this.slices.sort((a, b) => {
            if (a.identifier === b.identifier) {
                const [a_line, a_col] = a.getDecl();
                const [b_line, b_col] = b.getDecl();

                if (a_line !== b_line) {
                    return a_line - b_line;
                }

                return a_col - b_col;
            }

            return 0;
        });

        let sliceList = "";
        let recentSection = undefined;
        let newSection = false;

        const activeEditors = vscode.window.visibleTextEditors;

        for (const slice of this.slices) {
            // upon section change
            if (!recentSection || (recentSection !== slice.identifier)) {
                if (newSection) {
                    // close the previous section
                    sliceList += "</details>";
                }

                const fileActive = activeEditors.find(editor => {
                    return editor.document.uri.fsPath === fromFileTable(slice.getFile());
                });
                
                // create a new section to group
                // slices of alike identifier strings
                sliceList += `
                <details ${ (fileActive) ? "open" : "close"}>
                    <summary>${slice.identifier}</summary>\n
                `;

                recentSection = slice.identifier;
                newSection = true;
            }

            sliceList += `
            <li role="slice" tabindex="-1" data-profile="${slice.sliceId}">
                <svg class="icon" width="16" height="16">
                    <circle cx="8" cy="8" r="4" fill="#6666667e"></circle>
                </svg>
                ${slice.getDisplayString()}
            </li>
            `;
        }
        if (newSection) {
            // close the previous section if one was created
            sliceList += "</details>";
        }
        
        const baseDir = __dirname;

        const filePath = path.join(baseDir, "../../src/html/panel.html");
        let fileContent = await fs.promises.readFile(filePath, "utf8");

        // inject the slice list into the webview
        fileContent = fileContent.replace("{{slice_profiles}}",sliceList);

        const codiconsUri = this.panel.webview.asWebviewUri(vscode.Uri.joinPath(
            this.ctx.extensionUri, 'node_modules', '@vscode', 'codicons', 'dist', 'codicon.css'
        ));
        fileContent = fileContent.replace('{{codicons_uri}}', codiconsUri.toString());
        
        // convert the path to panel.js into a vscode uri in order to load it into
        // the panel.html page
        const scriptPath = vscode.Uri.file(
            path.join(this.ctx.extensionPath, 'src/html/js/panel.js')
        );
        const scriptUri = this.panel.webview.asWebviewUri(scriptPath);
        fileContent = fileContent.replace("{{script_uri}}", scriptUri.toString());

        this.panel.webview.html = fileContent;
    }

    /**
     * 
     * @param name slice profile name
     * @param file file path slice is contained within
     * @param sline target profile sline
     * @returns slice profile
     */
    private async FindSliceFromSline(name:string, file:string, sline: [Number,Number]) {
        const t_sline = `${sline?.[0]}:${sline?.[1]}`;
        const sp = this.slices.find(s => {
            if (s.sliceData.name === name) {
                for (const sline of s.slines) {
                    const matchingPosition:boolean  = t_sline === sline[1].ToString();
                    const matchingFile:boolean      = fromFileTable(s.sliceData.file) === file;

                    console.log(` |__ ${fromFileTable(s.sliceData.file)} === ${file}`);
    
                    if (matchingPosition && matchingFile) {
                        return s;
                    }
                }
            }
        });
        return sp;
    }

    private UpdateWalker(sp: SliceProfile, sline: [number, number] | undefined = undefined) {
        if (!this.panel) {
            console.error("[-] (UpdateWalker) Webview Panel not defined");
            return;
        }

        this.walker.setPanel(this.panel);
        this.walker.pushProfile(sp, sline);
        
        if (!sline) { sline = sp.getDecl(); }

        const targetString = `${sp.sliceData.name} ${sline[0]}:${sline[1]} ${sp.identifier}`;
        console.log(`[*] Find Target String -> ${targetString}`);

        // signal to focus on the find section
        // of the panel
        this.panel.webview.postMessage({
            command: 'update-find',
            findTarget: targetString
        });
    }

    async FindSlice(data: SliceSearch) {
        if (!this.panel) {
            console.error("[-] (FindSlice) Webview Panel not defined");
            return;
        }

        const { name, sline, file } = data;
        if (!sline) { return; }
        if (this.slices.length === 0) { return; }

        const sp = await this.FindSliceFromSline(name, file, sline);
        if (!sp) {
            vscode.window.showWarningMessage(`Slice not Found: ${name}`);
            return;
        }

        console.log(`Finding Slice Id -> ${sp.sliceId}`);

        // halt until the listener is active
        while (!this.panelActive) {
            console.log("[!] Waiting for panel listener to be active");
            await sleep(100);
        }

        this.UpdateWalker(sp, sline);

        // send signal to auto-select item
        this.panel.webview.postMessage({
            command: 'auto-select',
            sliceId: sp.sliceId
        });
    }

    async HideSlice(data: SliceSearch) {
        if (!this.panel) {
            console.error("[-] (HideSlice) Webview Panel not defined");
            return;
        }

        const { name, sline, file } = data;
        if (!sline) { return; }
        if (this.slices.length === 0) { return; }

        const sp = await this.FindSliceFromSline(name, file, sline);
        if (!sp) { return; }

        console.log(`Hiding Slice Id -> ${sp.sliceId}`);

        this.walker.popProfile(sp);

        // send signal to auto-select item
        this.panel.webview.postMessage({
            command: 'hide',
            sliceId: sp.sliceId
        });
    }

    async ClearHighlights() {
        this.visualizer?.ClearHighlights();
    }

    async SendEditNotify() {
        if (this.slices.length === 0) { return; }
        await this.visualizer?.SendEditNotify();
    }

    HasProfiles() { return this.slices.length > 0; }
    GetSlices() { return this.slices; }
    
    GetProfileWalker() { return this.walker; }
    GetProfileVisualizer() { return this.visualizer; }

    RefreshVisuals() {
        if (!this.panel) {
            console.error("[-] (RefreshVisuals) Webview Panel not defined");
            return;
        }

        this.panel.webview.postMessage({
            command: 'refresh'
        });
    }

    Filter(status: boolean) {
        this.panel?.webview.postMessage({
            command: 'filter-profiles',
            showAll: status
        });
    }
}