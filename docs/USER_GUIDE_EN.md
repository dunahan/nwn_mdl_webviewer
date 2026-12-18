# NWN MDL Viewer – User Guide

This guide explains how to use the **NWN MDL Viewer** for Neverwinter Nights 1: Enhanced Edition. It is intended for users who want to load, view, and inspect models in a web browser.

> **Live version:** [dunahan.github.io/nwn_mdl_webviewer](https://dunahan.github.io/nwn_mdl_webviewer/)  
> **Project and source code:** [github.com/dunahan/nwn_mdl_webviewer](https://github.com/dunahan/nwn_mdl_webviewer)

The images in this guide are **screenshots of the running NWN MDL Viewer**, supplied from an actual viewer session. The interface in these screenshots is set to English; labels may be translated when the German interface is selected. The screenshots illustrate specific states and may differ slightly from later application versions.

## Contents

- [1. Quick Start](#1-quick-start)
- [2. Preparing and Loading Files](#2-preparing-and-loading-files)
- [3. Interface Overview](#3-interface-overview)
- [4. Camera and Display Controls](#4-camera-and-display-controls)
- [5. Scene Graph and Node Inspector](#5-scene-graph-and-node-inspector)
- [6. Playing Animations](#6-playing-animations)
- [7. Adjusting PLT Colors](#7-adjusting-plt-colors)
- [8. Textures and Materials](#8-textures-and-materials)
- [9. Viewing Walkmeshes](#9-viewing-walkmeshes)
- [10. Browsing Tilesets with the Set Browser](#10-browsing-tilesets-with-the-set-browser)
- [11. Using Texture Hot-Reload](#11-using-texture-hot-reload)
- [12. Changing the Language and Theme](#12-changing-the-language-and-theme)
- [13. Troubleshooting](#13-troubleshooting)
- [14. Supported File Formats and Limitations](#14-supported-file-formats-and-limitations)

---

## 1. Quick Start

The easiest way to use the viewer is directly through GitHub Pages:

1. Open [https://dunahan.github.io/nwn_mdl_webviewer/](https://dunahan.github.io/nwn_mdl_webviewer/).
2. Wait for the interface to finish loading.
3. Drag an `.mdl` file onto the highlighted drop zone, or click the drop zone to browse for files.
4. Include the textures belonging to the model whenever possible.
5. Use the mouse to rotate and zoom the model.

![The NWN MDL Viewer after opening, before a model has been loaded](images/screenshots/01-empty-viewer.jpg)

*Figure: The initial viewer window. The drop zone is in the left sidebar; the main viewport is ready to display a model.*

No installation or local web server is required for normal browser use. The viewer can also decompile compiled binary `.mdl` files directly in the browser.

### Alternative: Local Use

Under **Releases** on the project's GitHub page, you can download the standalone file `nwn_mdl_webviewer.html`. Download it and open it in a modern browser. This release file is the simplest option for local use.

> **Note:** Building the application from source requires additional steps described in the project README. These steps are not necessary for normal use of the viewer.

## 2. Preparing and Loading Files

### Which files do I need?

For the most complete display, load the model file together with its associated resources:

| File | Purpose |
|---|---|
| `.mdl` | The 3D model. Both ASCII and binary formats are supported. |
| `.tga`, `.dds`, `.png`, `.jpg` | Image textures used by the model. |
| `.plt` | BioWare palette texture, for example for colorizable character parts. |
| `.mtr` | Enhanced Edition material definition with additional texture slots. |
| `.txi` | Texture metadata, for example transparency or animation settings. |
| `.wok` | Area walkmesh. |
| `.pwk` | Placeable walkmesh. |
| `.dwk` | Door walkmesh. |
| `.set` | Tileset definition used by the Set Browser. |
| `parts_robe.2da` | Optional mapping of the body parts hidden by a robe. |

You can select multiple files at once or drag them into the viewer together. This is especially important for models made up of several parts.

### Loading a Single Model

1. Place the `.mdl` file and any available textures in a folder.
2. Drag all required files onto the drop zone in the sidebar or directly onto the 3D viewport.
3. Alternatively, click **“Drop MDL + Textures here”** and select the files in the file picker.
4. Wait until the status bar reports that the model has loaded.

![The viewer's file drop zone, ready to accept MDL files and textures](images/screenshots/02-file-drop-zone.jpg)

*Figure: The actual file drop zone. You can click it to open the file picker or drag multiple files onto it.*

### Binary MDL Files

You do not need to convert compiled binary `.mdl` files with an external tool beforehand. The viewer detects the format and decompiles the file in the browser. A progress overlay displays the file name and a cancel button while the operation is running.

### Characters and Multi-Part Models

Characters often consist of several MDL files, such as body parts, clothing, cloaks, or equipment. Whenever possible, drag all related parts into the viewer **in a single operation**. The viewer will attempt to assemble them automatically.

The appropriate base skeleton is required to position and animate character parts correctly. Depending on the model, supermodel files may also be needed. If a required supermodel file is missing, the viewer reports it in the log. Load the named file as well.

**Tip:** If only part of a character appears, or it does not move as expected, first check whether all related MDL files and the base skeleton have been loaded.

## 3. Interface Overview

The interface mainly consists of the sidebar on the left and the large 3D viewport. The screenshot below shows the viewer with a character model loaded, its texture list and Scene Graph visible.

![NWN MDL Viewer with a dragon model loaded, showing the sidebar, texture list, Scene Graph and 3D viewport](images/screenshots/03-model-loaded.jpg)

*Figure: The running viewer after loading a multi-part character model. The sidebar contains model information and the Scene Graph; the 3D viewport displays the assembled model.*

| Area | Purpose |
|---|---|
| Language and Theme | Switch between English/German and the available visual themes. |
| File Drop Zone | Load MDL files and their associated resources. |
| Textures | List recognized or loaded textures. |
| Scene Graph | Display the model's node hierarchy and toggle individual nodes. |
| Animations | Select and play animations, pause playback, and change playback speed. |
| PLT Layers | Adjust the color palette layers of PLT textures. |
| Display Controls | Adjust lighting, wireframe opacity, mesh transparency, grid, floor, axes, and other helpers. |
| 3D Viewport | View, rotate, zoom, and pan around the model. |
| Status and Log | Check loading progress, information messages, warnings, and errors. |

Use the button at the left edge to collapse or expand the sidebar. This provides more room for the 3D view when needed.

![The viewer with its sidebar collapsed to provide more room for the viewport](images/screenshots/04-collapsed-sidebar.jpg)

*Figure: The sidebar in its collapsed state. The main viewport receives more screen space.*

## 4. Camera and Display Controls

### Controlling the Camera

| Action | Control |
|---|---|
| Rotate the model (orbit) | Hold the left mouse button and drag. |
| Zoom in or out | Scroll the mouse wheel. |
| Pan the view | Hold the middle or right mouse button and drag. |
| Reset the view | Click **“↺ Cam”** or **“Reset Camera”** in the sidebar. |

Touch devices support pinch-to-zoom and one- or two-finger gestures.

### Display Options

- **Wireframe:** Displays a wireframe overlay. The slider controls its opacity.
- **Lighting:** Increases or decreases the lighting intensity.
- **Mesh:** Controls the overall transparency of the model geometry.
- **Smoothing:** Switches between smooth and flat shading of surface normals.
- **Grid:** Shows or hides the ground grid.
- **Floor:** Shows or hides the floor plane.
- **Axes:** Displays the world-space axes.
- **BBox:** Shows the model's bounding box.
- **Rotate:** Turns continuous model rotation on or off.
- **Skeleton:** Displays the skeleton/bone structure for supported models.

These buttons act as toggles. Click a button again to turn the option off.

## 5. Scene Graph and Node Inspector

The Scene Graph lists the individual components of a model in a hierarchy. Depending on the model, it may contain mesh, skin, dummy, emitter, light, and walkmesh nodes.

### Showing and Hiding Nodes

- Click the visibility icon next to a node to show or hide it in the 3D view.
- **All** makes all nodes visible.
- **None** hides all nodes.
- The type buttons **MESH**, **SKIN**, **DUMMY**, **EMIT**, **LIGHT**, **AABB**, and **DANG** toggle all nodes of the corresponding type together.

### Opening the Node Inspector

Click a node's name in the Scene Graph. The node is selected and the **Node Inspector** panel opens. Depending on the node type, it displays properties such as node type, parent node, vertex and face counts, texture/bitmap, position, and material or lighting values.

![Node Inspector showing the BADGER THORAX mesh and its properties](images/screenshots/12-node-inspector.webp)

*The example shows the selected `BADGER THORAX` mesh. The Inspector reports its type (`trimesh`), parent, vertex and face counts, bitmap (`c_badger`), position, diffuse colour, and alpha value. The selected mesh is highlighted in the 3D viewport.*

You can also select a mesh directly in the 3D viewport using **Ctrl+Click** (on macOS: **Cmd+Click**). The selected mesh is highlighted. Ctrl/Cmd-click an empty area to clear the selection.

The Inspector panel can be moved and its display size can be adjusted.


## 6. Playing Animations

If the loaded model contains animation data, it is available in the **Animations** section.

1. Expand the **Animations** section in the sidebar, if necessary.
2. Select the animation you want from the drop-down list.
3. Click **▶** to start or pause playback.
4. Drag the timeline slider to jump to a specific point in the animation.
5. Select a playback speed: **¼×**, **½×**, **1×**, or **2×**.

Animations from a required supermodel can be used together with the base skeleton. If a required supermodel file is missing, the log reports this.

### Detaching the Animation Panel

Click the **⇱** icon in the Animations panel header to detach it from the sidebar and turn it into a freely movable window. Click **⇲** to dock it again. The panel's position and docked/floating state are saved in the browser.

![The detached Animations panel with animation selector, playback controls, timeline and speed presets](images/screenshots/05-floating-animation-panel.jpg)

*Figure: The Animations panel detached from the sidebar.*

## 7. Adjusting PLT Colors

PLT files are BioWare palette textures. They contain several independently colorizable layers and are primarily used for NWN character models.

Load the matching `.plt` file together with the model. You can adjust the available layers in the **PLT Layers** section:

| Layer | Meaning |
|---|---|
| Skin | Skin color |
| Hair | Hair color |
| Metal 1 / Metal 2 | Metal color channels |
| Cloth 1 / Cloth 2 | Cloth color channels |
| Leather 1 / Leather 2 | Leather color channels |
| Tattoo 1 / Tattoo 2 | Tattoo color channels |

The selected colors are applied to the affected model parts. Depending on the model and its PLT texture, some layers may not be visible or used.

![The floating PLT Layers panel showing the available color layers for a model part](images/screenshots/06-plt-layers.jpg)

*Figure: The PLT Layers panel. The screenshot shows the palette layers available for the selected character part.*

The PLT panel can also be detached from the sidebar using **⇱** and docked again using **⇲**.

## 8. Textures and Materials

The viewer supports TGA, DDS, PNG, and JPG image textures. It can also process PLT palettes, MTR material definitions, and TXI metadata.

After loading, recognized textures are listed in the **Textures** section. MTR materials can use several slots, for example Diffuse, Normal, Specular, Roughness, Height, and Emissive.

MTR slots use the following status symbols:

| Symbol | Meaning |
|---|---|
| ✓ | The referenced texture has been loaded. |
| ? | The slot references a texture that has not been loaded. |
| — | No texture is defined for this slot. |

Missing textures can often be supplied by dragging the corresponding image files into the viewer. Check the log at the bottom of the window as well, if necessary.

## 9. Viewing Walkmeshes

Walkmeshes describe walkable surfaces and collision or interaction geometry. The viewer supports three types:

| File | Use | Button |
|---|---|---|
| `.wok` | Area walkmesh | **Walkmesh** |
| `.pwk` | Placeable walkmesh | **PWK** |
| `.dwk` | Door walkmesh | **DWK** |

Load the relevant file together with the model. Once matching walkmesh data is available, the corresponding button becomes active. Use it to show or hide the geometry.

The color-picker icon **🎨** in the 3D area also provides color controls for WOK, PWK, and DWK geometry. You can use it to distinguish surfaces or regions.

For doors, you can switch between **Closed**, **Open 1**, and **Open 2** states. Use the pin icon next to PWK, DWK, or Walkmesh to keep that display enabled when loading another model.

## 10. Browsing Tilesets with the Set Browser

The **Set Browser** reads the INI-style `.set` definition of an NWN tileset and lets you search the tiles described in that file.

1. First enable **Watch Folder** (see [Using Texture Hot-Reload](#11-using-texture-hot-reload)).
2. Click **Set Browser** in the sidebar.
3. In the panel, click **Load .set** and open the desired `.set` file.
4. Use the search field to filter tiles or model names.
5. Select a group from the group drop-down, if needed.
6. Click an available tile to load its MDL. A group can also be loaded together, provided its MDL files are present in the watched folder.

The browser indicates whether a tile is available or already loaded. If a file on disk changes, the affected tile can be marked for reloading.

![The Set Browser displaying tiles from a loaded tileset alongside the corresponding 3D geometry](images/screenshots/09-set-browser-tiles.jpg)

*Figure: The Set Browser in tile view. The screenshot also shows Watch Folder active; tile availability is linked to files in the watched folder.*

![A tileset group loaded into the 3D viewport, with the corresponding group selected in the Set Browser](images/screenshots/10-set-browser-group.jpg)

*Figure: A group of tiles loaded together. The viewer displays the combined geometry and reports the group load in the log.*

> **Important:** The Set Browser requires the corresponding MDL files to be present in the folder selected for watching. Loading the `.set` file alone is not enough to reconstruct missing tile models.

## 11. Using Texture Hot-Reload

**Watch Folder** monitors a local folder. When a texture in that folder changes, the viewer reloads it and updates the affected materials without requiring you to reload the model.

1. Load a model first.
2. Click **Watch Folder**.
3. Select the folder containing the textures (and, when using the Set Browser, the tile MDL files).
4. Grant the browser the requested permission to access the folder.
5. Edit a texture externally and save the file. The viewer detects the change and updates the scene.
6. Stop monitoring by clicking **Stop Watching**.

The watcher can also load missing textures from the selected folder.

**Browser support:** In a regular browser, this feature requires the File System Access API, which is supported by Chrome and Edge. It is not available in Firefox. The separate Tauri desktop app also provides a native folder picker.

## 12. Changing the Language and Theme

Two drop-down lists are located at the top of the sidebar:

- **Language:** Select **English** or **Deutsch**. The interface switches immediately.
- **Theme:** Select **Default** or **High Contrast**. Choose **Custom…** to load your own JSON theme file.

A loaded custom theme is stored in the browser and restored on a later visit in the same browser, unless the website data has been cleared.

![The language selector showing English and German](images/screenshots/07-language-menu.jpg)

*Figure: The language selector.*

![The theme selector showing Default, High Contrast and Custom options](images/screenshots/11-theme-menu.jpg)

*Figure: The theme selector and its available options.*

## 13. Troubleshooting

| Problem | Possible cause and solution |
|---|---|
| The viewer does not start | The browser or graphics driver may not support WebGL 2. Open `diagnose.html` from the repository to check the requirements. |
| The model is not displayed | Check the status bar and log. Make sure a valid `.mdl` file was loaded. |
| The model appears incomplete | A character may be missing additional body parts, its base skeleton, or supermodel files. Load all required files together or add the missing files. |
| Textures are missing | Load the matching TGA/DDS/PNG/JPG files. For MTR models, the Node Inspector shows the status of individual texture slots. |
| The surface looks too faceted or unusual | Toggle **Smoothing** and check the result again. Some NWN models use special double-sided materials. |
| Watch Folder or Set Browser is unavailable | Use Chrome, Edge, or the desktop app. The required browser API is not available in Firefox. |
| No animation is available | Not every model contains its own animations. Character models may also require their base skeleton or supermodel. |

### Opening the Log

The status bar is at the bottom of the viewer. Click the small triangle or log control to show or hide the log. Errors open the log automatically; warnings are also indicated by the counter.

![The viewer's log panel showing informational messages and warnings](images/screenshots/08-error-log.jpg)

*Figure: The log panel. Messages include missing textures and required supermodel files, which can help diagnose an incomplete model load.*

## 14. Supported File Formats and Limitations

### Supported File Formats

| Format | Support |
|---|---|
| `.mdl` | ASCII and binary MDL; binary files are decompiled in the browser. |
| `.tga` | TGA textures (supported image types 2, 3, 10, and 11). |
| `.dds` | DDS textures, including DXT and ATI1/ATI2 variants. |
| `.png`, `.jpg` | Standard image textures. |
| `.plt` | BioWare Palette Texture with ten color layers. |
| `.mtr` | Enhanced Edition material definitions. |
| `.txi` | Texture metadata and certain procedural or animated effects. |
| `.wok`, `.pwk`, `.dwk` | Area, Placeable, and Door walkmeshes. |
| `.set` | Tileset definitions and group mappings. |
| `.2da` | `parts_robe.2da` for mapping hidden body parts. Other 2DA files are ignored. |

### Known Limitations

- Not every model variant or edge case has been tested; some display artifacts may occur.
- Secondary UV channels (`tverts1`/`tverts2`/`tverts3`) are detected but are not currently rendered.
- `reference` nodes are detected and marked, but the referenced sub-model is not automatically loaded into the scene.
- Supermodel references are not automatically loaded from arbitrary external files. Required files must be supplied separately.
- Export to glTF or OBJ is not currently implemented.

---

## Further Links

- [Live Viewer](https://dunahan.github.io/nwn_mdl_webviewer/)
- [GitHub Repository](https://github.com/dunahan/nwn_mdl_webviewer)
- [Download Releases](https://github.com/dunahan/nwn_mdl_webviewer/releases)
- [Desktop Version (Tauri)](https://github.com/dunahan/nwn_mdl_viewer_tauri)
- [CleanModels EE](https://github.com/plenarius/cleanmodels)

*This guide covers how to use the viewer. It is not a reference for the internal MDL file structure or the project's build process.*
