/* ═══════════════════════════════════════════════
   NWN MDL Viewer — Internationalization (i18n)
   ═══════════════════════════════════════════════ */


// ─────────────────────────────────────────────
//  i18n — Internationalisation
//  - Both core languages ​​(en/de) are embedded → works locally (file://) as well.
//  - Load additional languages ​​via ?lang=fr (requires an HTTP server or GitHub Pages)
//  - Language switcher dropdown in the sidebar
// ─────────────────────────────────────────────

const I18N_BUNDLE = {
  en: {
    _meta: { language: 'English', code: 'en' },
    logo_subtitle:'Neverwinter Nights 1 · Enhanced Edition',
    drop_title:'Drop MDL + Textures here', drop_or:'or click to open',
    drop_hint:'Multiple files at once supported',
    textures_heading:'Textures', scene_graph:'Scene Graph',
    no_file_loaded:'No file loaded', ctrl_wireframe:'Wireframe',
    ctrl_lighting:'Lighting', ctrl_mesh_opacity:'Mesh', btn_normals:'Smoothing', btn_grid:'Grid', btn_walkmesh:'Walkmesh', btn_pwk:'PWK', btn_dwk:'DWK',
    wok_pin_title: 'Fix WOK when loading next model', pwk_pin_title: 'Fix PWK when loading next model',
    wok_pinned_on: 'Walkmesh fixed — persists when loading new models.', pwk_pinned_on: 'PWK is fixed — remains preserved when loading new models.',
    dwk_state_closed:'Closed', dwk_state_open1:'Open 1', dwk_state_open2:'Open 2',
    dwk_pin_title:'Fix DWK when loading next model', dwk_pinned_on:'DWK is pinned — kept on next load',
    btn_bbox:'BBox', btn_axes:'Axes', btn_rotate:'Rotate', btn_resetcam:'↺ Cam', btn_skeleton:'Skeleton', btn_floor:'Floor',
    ntb_all:'All', ntb_none:'None', colordrop_wok: 'WOK surfaces', colordrop_pwk: 'PWK regions', colordrop_dwk: 'DWK door geometry', colordrop_label: "WOK/PWK/DWK Mesh-Colors",
    colordrop_pwk_wg: 'Walk Geometry', colordrop_pwk_iop: 'Interaction Point',
    colordrop_dwk_wg: 'Walk Geometry', colordrop_dwk_dp: 'Door Position', anim_heading:'Animations', anim_speed:'Speed:',
    empty_title:'Load MDL File',
    empty_hint:'Drag & Drop · ASCII Format · Compiled',
    hud_camera:'Camera', hud_orbit:'LMB Orbit', hud_zoom:'RMB/Wheel Zoom',
    hud_pan:'MMB Pan', hud_vertices:'Vertices', hud_faces:'Faces',
    hud_nodes:'Nodes', axis_up:'Y (up)',
    sidebar_toggle_title:'Toggle sidebar', log_toggle_title:'Toggle log',
    // nodes scene graph
    nd_type:'Type', nd_parent:'Parent', nd_vertices:'Vertices',
    nd_faces:'Faces', nd_bitmap:'Bitmap', nd_position:'Position',
    nd_diffuse:'Diffuse', nd_alpha:'Alpha',
    nd_dangle_info:'Physics Mesh', nd_dangle_info_label:'Type Info',
    nd_close_title:'Close', nd_drag_title:'Drag to move',
    // info msgs
    info_supermodel:'Supermodel', info_class:'Class', info_nodes:'Nodes',
    info_vertices:'Vertices', info_faces:'Triangles', info_anims:'Animations',
    info_meshes_suffix:'Meshes', vis_toggle_title:'Toggle visibility',
    // status msgs
    status_ready:'Ready — drop or open a file', status_prefix:'Status',
    status_loading:'Loading {n} file(s)…',
    status_tex_loaded:'Texture loaded: {name} ({n}/{total})',
    status_tex_applied:'{n} texture(s) applied to existing model.',
    status_model_loaded:'Model loaded: {name} ({cls})',
    status_model_tex:'Model loaded: {name} — {n} texture(s) applied.',
    status_parse:'Parsing MDL: {name} …',
    status_no_files:'No .mdl or .tga files recognised.',
    status_read_error:'Error reading file.',
    status_tga_error:'TGA error: {name} — {msg}',
    status_lang_loaded:'Language: {lang}',
    status_lang_fallback:'Language file not found — using English.',
    status_mtr_loaded: 'MTR loaded: {name}',
    status_mtr_error:  'MTR error: {name} — {msg}',
    status_txi_loaded: 'TXI loaded: {name}',
    err_txi_load:      'TXI load error: {name} — {msg}',
    // error msg
    err_no_nodes:'No nodes found. Is this a decompiled ASCII file?',
    err_parse_title:'Parse error:',
    err_parse_hint:'Please make sure the file is a decompiled ASCII .mdl file.',
    // supermodel animations
    super_no_anims:'Supermodel "{name}" has no animations.',
    super_anims_merged:'Supermodel "{name}": {n} animations applied.',
    super_anims_loaded:'Animations from "{name}" loaded — {n} animations available.',
    super_not_found:'No matching supermodel file found in the selection.',
    super_mdl_error:'MDL parse error: {name}',
    super_pending_warn:'Model "{name}" references supermodel "{super}".',
    super_pending_info:'→ Please load "{super}.mdl" additionally to activate animations.',
    super_pending_status:'Supermodel "{super}" required → please load additionally.',
    // plt functions
    plt_heading:          'PLT Layers',
    plt_row_label:        'Row ',
    plt_layer_0:          'Skin',
    plt_layer_1:          'Hair',
    plt_layer_2:          'Metal 1',
    plt_layer_3:          'Metal 2',
    plt_layer_4:          'Cloth 1',
    plt_layer_5:          'Cloth 2',
    plt_layer_6:          'Leather 1',
    plt_layer_7:          'Leather 2',
    plt_layer_8:          'Tattoo 1',
    plt_layer_9:          'Tattoo 2',
    plt_expand_all:       'Expand all',
    plt_collapse_all:     'Collapse all',
    // decompile loading msg
    dcmp_title:           'Decompiling…',
    dcmp_hint:            'Binary MDL · Please wait',
    dcmp_cancel:          'Cancel',
    dcmp_cancelled:       'Decompile cancelled.',
    dcmp_phase_fetch:              'Downloading WASM… {pct}%',
    dcmp_phase_fetch_indeterminate:'Downloading WASM…',
    dcmp_phase_decode:             'Decoding…',
    dcmp_phase_compile:            'Compiling WASM…',
    dcmp_phase_instantiate:        'Instantiating…',
    dcmp_phase_wait:               'Starting up…',
    dcmp_phase_ready:              'Ready',
    dcmp_phase_decompile:          'Decompiling…',
    // cleanmodels-wasm module messages
    cm_start:             '[cleanmodels] Start, mode: {mode}',
    cm_no_wasm_exec:      '[cleanmodels] wasm_exec.js missing.',
    cm_script_error:      'Script load error: {src}',
    cm_loading_b64:       '[cleanmodels] Loading {src}',
    cm_b64_missing:       '{src} missing.',
    cm_b64_decoded:       '[cleanmodels] Base64 decoded: {size} MB',
    cm_wasm_loaded:       '[cleanmodels] WASM loaded: {size} MB',
    cm_instantiated:      '[cleanmodels] Instance created, starting go.run()…',
    cm_timeout:           'cleanmodels: Timeout — window.cleanmodels not available.',
    cm_ready:             '[cleanmodels] Module ready. Version: {ver}',
    cm_load_error:        '[cleanmodels] Load error:',
    cm_unknown_error:     'Unknown error',
    cm_decompile_error:   'cleanmodels.decompile: {msg}',
    cm_decompile_ok:      '[cleanmodels] Decompilation successful, {n} characters.',
    // WASM / Decompiler
    wasm_loading:         '[WASM] Loading decompiler…',
    wasm_unavailable:     '[WASM] Decompiler unavailable: {msg}',
    wasm_no_binary:       '[WASM] No binary found for "{name}".',
    dcmp_decompiling:     '[cleanmodels] Decompiling "{name}"…',
    dcmp_done:            '[cleanmodels] "{name}" done.',
    dcmp_error:           '[cleanmodels] "{name}" error: {msg}',
    // File load errors
    err_wok_load:         'WOK "{name}": {msg}',
    err_pwk_load:         'PWK "{name}": {msg}',
    err_tga_load:         'TGA "{name}": {msg}',
    err_dds_load:         'DDS "{name}": {msg}',
    err_plt_load:         'PLT "{name}": {msg}',
    // Emitter node detail panel
    nd_em_section:        'Emitter',
    nd_em_texture:        'Texture',
    nd_em_blend:          'Blend',
    nd_em_update:         'Update',
    nd_em_render:         'Render',
    nd_em_birthrate:      'Birthrate',
    nd_em_birthrate_unit: '/s',
    nd_em_lifeexp:        'Life Exp',
    nd_em_lifeexp_unit:   ' s',
    nd_em_velocity:       'Velocity',
    nd_em_size:           'Size Start\u2192End',
    nd_em_alpha:          'Alpha Start\u2192End',
    nd_em_color:          'Color',
    nd_em_grav:           'Gravity',
    nd_em_drag:           'Drag',
    nd_em_spread:         'Spread',
    nd_em_chunk:          'Chunk Model',
    nd_em_grid:           'Sprite Grid',
    nd_em_grid_frame:     'frame',
    nd_em_birthrate_key:  '[animated]',
    // Node Inspector — Light
    nd_lt_section:        'Light',
    nd_lt_color:          'Color',
    nd_lt_radius:         'Radius',
    nd_lt_multiplier:     'Multiplier',
    nd_lt_ambient_only:   'Ambient Only',
    nd_lt_ndynamic:       'Dyn. Type',
    nd_lt_affect_dynamic: 'Affect Dynamic',
    nd_lt_priority:       'Priority',
    nd_lt_fading:         'Fading',
    nd_lt_shadow:         'Shadow',
    nd_lt_yes:            'yes',
    nd_lt_no:             'no',
    err_theme_load:       'Theme error: {msg}',
    err_theme_variables:  'Field "variables" missing.',
    // Emitter log messages
    log_em_init:          '[Emitter] "{name}" initialised',
    log_em_init_pending:  ' (texture pending: "{tex}")',
    log_em_error:         '[Emitter] "{name}" error: {msg}',
    log_em_tex_pending:   '(texture pending: "{tex}")',
    log_em_lightning_static: ' [lightning, static beam]',
    // multipart msg
    log_multi_part:       'Multi-Part assembly: "{part}" merged into "{base}"',
    log_char_part:        'Character assembly: "{part}" merged into "{base}"',
    log_char_assembly:    'Multi-Part model loading...',
    log_char_positioned:  'Character parts positioned via bounding-box stacking',
    log_char_skeleton:    'Base skeleton found: {name} — using exact attachment positions',
    log_char_bone:        'Part {part} → bone {bone} (Z: {z})',
    log_char_robe:        'Robe: {n} body part(s) hidden ({parts})',
    log_char_robe_anchor: 'Robe "{part}" placed on the skeleton (z offset {z})',
    log_char_robe_fit:    'Robe "{part}": no helper nodes — offset estimated from the mesh (z {z})',
    log_char_robe_skin:   'Skinned robe "{name}" bound to the skeleton ({n} node(s))',
    log_char_robe_autoskin: 'Robe "{part}": rigid mesh — skin weights generated from the skeleton ({n} vertices)',
    status_2da_loaded:    'parts_robe.2da loaded: {name} ({n} robe row(s))',
    log_char_cloak:        'Cloak "{name}" attached to skeleton ({n} node(s))',
    log_char_cloak_noskel: 'Cloak "{name}" skipped — base skeleton required for skinning',
    // missing texture report
    tex_missing_none:     'All referenced textures loaded ✓',
    tex_missing_header:   'Missing textures ({n}) — not yet loaded:',
    extra_uv_stage_warn:  '{n} node(s) use a second UV stage (tverts1/2/3) — not rendered yet.',
    ref_model_not_loaded: 'Reference node "{name}" points to "{ref}" — not loaded/merged into the scene.',
    // walkmesh
    wok_loaded:           'Walkmesh loaded: {nodes} node(s), {faces} face(s).',
    // placeable walk geometry
    pwk_loaded:           'PWK loaded: {nodes} mesh(es), {faces} face(s), {iop} interaction point(s).',
    pwk_no_geom:          'PWK: no geometry or interaction points found.',
    // door walk geometry
    dwk_loaded:           'DWK loaded: {nodes} mesh(es), {faces} face(s), {dp} door position(s).',
    dwk_no_geom:          'DWK: no geometry or door positions found.',
    err_dwk_load:         'DWK "{name}": {msg}',
    // Hot-Reload (Texture Watch)
    hr_btn_watch:         'Watch Folder',
    hr_btn_stop:          'Stop Watch',
    hr_watching:          'Watching: {n} file(s)',
    hr_reloaded:          'Hot-Reload: {name} updated',
    hr_not_supported:     'Hot-Reload requires Chrome or Edge.',
    hr_dir_picked:        '{n} texture(s) found, watching…',
    hr_no_textures:       'No texture files found in folder.',
    hr_parse_error:       'Hot-Reload parse error: {name} — {msg}',
    hr_filled_missing:    '{n} missing texture(s) loaded from watch folder.',
    hr_indicator_title:   'Texture is being watched for changes',
    hr_watching_node:     'Watching: {names}',
    // Set Browser
    btn_set_browser:      '🗃 Set Browser',
    sb_panel_title:       'Set Browser',
    sb_load_btn:          '📂 Load .set',
    sb_filter_ph:         'Filter tile / model…',
    sb_group_all:         'All Groups',
    sb_tile_count:        '{n} Tiles',
    sb_no_set:            'No .set file loaded',
    sb_loaded:            'Set loaded: {name} ({n} tiles)',
    sb_tile_loaded:       'Tile #{nr} loaded: {model}',
    sb_tile_changed:      'File changed on disk — click tile to reload ({model})',
    sb_tile_unavail:      'MDL not in watch folder',
    sb_tile_available:    '#{nr} {model} — click to load',
    sb_tile_active_tip:   'Loaded: #{nr} {model}',
    sb_read_error:        'Error reading .set file: {name} — {msg}',
    sb_load_error:        'Error loading tile model: {model} — {msg}',
    sb_group_loaded:      'Group loaded: {n} tiles',
    sb_group_empty:       'No tiles available in watch folder for this group',
    sb_group_file_error:      '[Group] File not readable: {name}',
    sb_group_decompile_error: '[Group] Decompile error: {name} — {msg}',
    sb_group_parse_error:     '[Group] Parse error: {name} — {msg}',
    sb_watch_hint:        'Activate \'Watch Folder\' in the sidebar to load tile models.',
    sb_watch_unsupported: 'Watch Folder requires Chrome or Edge.',
    anim_duplicate_name:  'Animation "{name}" found more than once — the first one is kept.',
    // Floating Panel Manager
    fp_float_title:       'Detach panel',
    fp_dock_title:        'Dock panel',
  },
  de: {
    _meta: { language: 'Deutsch', code: 'de' },
    logo_subtitle:'Neverwinter Nights 1 · Enhanced Edition',
    drop_title:'MDL + Texturen ablegen', drop_or:'oder klicken zum Öffnen',
    drop_hint:'Mehrere Dateien gleichzeitig möglich',
    textures_heading:'Texturen', scene_graph:'Szenen-Graph',
    no_file_loaded:'Keine Datei geladen', ctrl_wireframe:'Gitterlinien',
    ctrl_lighting:'Beleuchtung', ctrl_mesh_opacity:'Mesh', btn_normals:'Glätten', btn_grid:'Raster', btn_walkmesh:'Walkmesh', btn_pwk:'PWK', btn_dwk:'DWK',
    wok_pin_title: 'WOK beim nächsten Modell-Laden fixieren', pwk_pin_title: 'PWK beim nächsten Modell-Laden fixieren',
    wok_pinned_on: 'Walkmesh ist fixiert — bleibt beim Laden neuer Modelle erhalten', pwk_pinned_on: 'PWK ist fixiert — bleibt beim Laden neuer Modelle erhalten',
    dwk_state_closed:'Geschlossen', dwk_state_open1:'Auf 1', dwk_state_open2:'Auf 2',
    dwk_pin_title:'DWK beim nächsten Modell-Laden fixieren', dwk_pinned_on:'DWK ist fixiert — bleibt beim Laden neuer Modelle erhalten',
    btn_bbox:'BBox', btn_axes:'Achsen', btn_rotate:'Rotation', btn_resetcam:'↺Kam', btn_skeleton:'Skelett', btn_floor:'Boden',
    ntb_all:'Alles', ntb_none:'Nichts', colordrop_wok: 'WOK Oberflächen', colordrop_pwk: 'PWK Regionen', colordrop_dwk: 'DWK Tür-Geometrie', colordrop_label: "WOK/PWK/DWK Mesh-Farben",
    colordrop_pwk_wg: 'Begehbarer Bereich', colordrop_pwk_iop: 'Interaktionspunkt',
    colordrop_dwk_wg: 'Begehbarer Bereich', colordrop_dwk_dp: 'Türposition', anim_heading:'Animationen', anim_speed:'Tempo:',
    empty_title:'MDL Datei laden',
    empty_hint:'Drag & Drop · ASCII-Format · Compiliert',
    hud_camera:'Kamera', hud_orbit:'LMB Orbit', hud_zoom:'RMB/Rad Zoom',
    hud_pan:'MMB Pan', hud_vertices:'Vertices', hud_faces:'Faces',
    hud_nodes:'Nodes', axis_up:'Y (oben)',
    sidebar_toggle_title:'Sidebar ein-/ausblenden', log_toggle_title:'Log ein-/ausblenden',
    // nodes scene graph
    nd_type:'Typ', nd_parent:'Eltern', nd_vertices:'Vertices',
    nd_faces:'Faces', nd_bitmap:'Bitmap', nd_position:'Position',
    nd_diffuse:'Diffuse', nd_alpha:'Alpha',
    nd_dangle_info:'Physik-Mesh', nd_dangle_info_label:'Typ-Info',
    nd_close_title:'Schließen', nd_drag_title:'Verschieben',
    // info msgs
    info_supermodel:'Supermodel', info_class:'Klasse', info_nodes:'Nodes',
    info_vertices:'Vertices', info_faces:'Dreiecke', info_anims:'Animationen',
    info_meshes_suffix:'Meshes', vis_toggle_title:'Sichtbarkeit umschalten',
    // status msgs
    status_ready:'Bereit — Datei ablegen oder öffnen', status_prefix:'Status',
    status_loading:'Lade {n} Datei(en)…',
    status_tex_loaded:'Textur geladen: {name} ({n}/{total})',
    status_tex_applied:'{n} Textur(en) auf bestehendes Modell angewendet.',
    status_model_loaded:'Modell geladen: {name} ({cls})',
    status_model_tex:'Modell geladen: {name} — {n} Textur(en) angewendet.',
    status_parse:'Parse MDL: {name} …',
    status_no_files:'Keine .mdl oder .tga Dateien erkannt.',
    status_read_error:'Fehler beim Lesen der Datei.',
    status_tga_error:'TGA-Fehler: {name} — {msg}',
    status_lang_loaded:'Sprache: {lang}',
    status_lang_fallback:'Sprache nicht gefunden — Englisch als Fallback.',
    status_mtr_loaded: 'MTR geladen: {name}',
    status_mtr_error:  'MTR-Fehler: {name} — {msg}',
    status_txi_loaded: 'TXI geladen: {name}',
    err_txi_load:      'TXI-Ladefehler: {name} — {msg}',
    // Error msg
    err_no_nodes:'Keine Nodes gefunden. Ist die Datei im ASCII-Format?',
    err_parse_title:'Fehler beim Parsen:',
    err_parse_hint:'Stellen Sie sicher, dass es sich um eine decompilierte ASCII .mdl Datei handelt.',
    // supermodel animations
    super_no_anims:'Supermodel "{name}" hat keine Animationen.',
    super_anims_merged:'Supermodel "{name}": {n} Animationen übernommen.',
    super_anims_loaded:'Animationen von "{name}" geladen — {n} Animationen verfügbar.',
    super_not_found:'Keine passende Supermodel-Datei in der Auswahl gefunden.',
    super_mdl_error:'MDL-Fehler: {name}',
    super_pending_warn:'Modell "{name}" verweist auf Supermodel "{super}".',
    super_pending_info:'→ Bitte "{super}.mdl" zusätzlich laden um Animationen zu aktivieren.',
    super_pending_status:'Supermodel "{super}" benötigt → bitte zusätzlich laden.',
    // plt functions
    plt_heading:          'PLT Layer',
    plt_row_label:        'Zeile ',
    plt_layer_0:          'Haut',
    plt_layer_1:          'Haar',
    plt_layer_2:          'Metall 1',
    plt_layer_3:          'Metall 2',
    plt_layer_4:          'Stoff 1',
    plt_layer_5:          'Stoff 2',
    plt_layer_6:          'Leder 1',
    plt_layer_7:          'Leder 2',
    plt_layer_8:          'Tattoo 1',
    plt_layer_9:          'Tattoo 2',
    plt_expand_all:       'Alle aufklappen',
    plt_collapse_all:     'Alle zuklappen',
    // decompile loading msg
    dcmp_title:           'Dekompiliere…',
    dcmp_hint:            'Binäres MDL · Bitte warten',
    dcmp_cancel:          'Abbrechen',
    dcmp_cancelled:       'Dekompilierung abgebrochen.',
    dcmp_phase_fetch:              'Lade WASM… {pct}%',
    dcmp_phase_fetch_indeterminate:'Lade WASM…',
    dcmp_phase_decode:             'Dekodiere…',
    dcmp_phase_compile:            'Kompiliere WASM…',
    dcmp_phase_instantiate:        'Initialisiere…',
    dcmp_phase_wait:               'Starte…',
    dcmp_phase_ready:              'Bereit',
    dcmp_phase_decompile:          'Dekompiliere…',
    // cleanmodels-wasm Modul-Meldungen
    cm_start:             '[cleanmodels] Start, Modus: {mode}',
    cm_no_wasm_exec:      '[cleanmodels] wasm_exec.js fehlt.',
    cm_script_error:      'Script-Ladefehler: {src}',
    cm_loading_b64:       '[cleanmodels] Lade {src}',
    cm_b64_missing:       '{src} fehlt.',
    cm_b64_decoded:       '[cleanmodels] Base64 dekodiert: {size} MB',
    cm_wasm_loaded:       '[cleanmodels] WASM geladen: {size} MB',
    cm_instantiated:      '[cleanmodels] Instanz erzeugt, go.run() wird gestartet…',
    cm_timeout:           'cleanmodels: Timeout — window.cleanmodels nicht verfügbar.',
    cm_ready:             '[cleanmodels] Modul bereit. Version: {ver}',
    cm_load_error:        '[cleanmodels] Ladefehler:',
    cm_unknown_error:     'Unbekannter Fehler',
    cm_decompile_error:   'cleanmodels.decompile: {msg}',
    cm_decompile_ok:      '[cleanmodels] Dekompilierung erfolgreich, {n} Zeichen.',
    // WASM / Dekompiler
    wasm_loading:         '[WASM] Dekompiler wird geladen…',
    wasm_unavailable:     '[WASM] Dekompiler nicht verfügbar: {msg}',
    wasm_no_binary:       '[WASM] Keine Binärdatei für „{name}" gefunden.',
    dcmp_decompiling:     '[cleanmodels] Dekompiliere „{name}"…',
    dcmp_done:            '[cleanmodels] „{name}" fertig.',
    dcmp_error:           '[cleanmodels] „{name}" Fehler: {msg}',
    // Datei-Ladefehler
    err_wok_load:         'WOK „{name}": {msg}',
    err_pwk_load:         'PWK „{name}": {msg}',
    err_tga_load:         'TGA „{name}": {msg}',
    err_dds_load:         'DDS „{name}": {msg}',
    err_plt_load:         'PLT „{name}": {msg}',
    // Emitter Node-Detail-Panel
    nd_em_section:        'Emitter',
    nd_em_texture:        'Textur',
    nd_em_blend:          'Blend',
    nd_em_update:         'Update',
    nd_em_render:         'Render',
    nd_em_birthrate:      'Geburtsrate',
    nd_em_birthrate_unit: '/s',
    nd_em_lifeexp:        'Lebensdauer',
    nd_em_lifeexp_unit:   ' s',
    nd_em_velocity:       'Geschwindigkeit',
    nd_em_size:           'Größe Start\u2192Ende',
    nd_em_alpha:          'Alpha Start\u2192Ende',
    nd_em_color:          'Farbe',
    nd_em_grav:           'Schwerkraft',
    nd_em_drag:           'Luftwiderstand',
    nd_em_spread:         'Streuung',
    nd_em_chunk:          'Chunk-Modell',
    nd_em_grid:           'Sprite-Raster',
    nd_em_grid_frame:     'Frame',
    nd_em_birthrate_key:  '[animiert]',
    // Node Inspector — Licht
    nd_lt_section:        'Licht',
    nd_lt_color:          'Farbe',
    nd_lt_radius:         'Radius',
    nd_lt_multiplier:     'Multiplikator',
    nd_lt_ambient_only:   'Nur Umgebung',
    nd_lt_ndynamic:       'Dyn. Typ',
    nd_lt_affect_dynamic: 'Dyn. Berechnung',
    nd_lt_priority:       'Priorität',
    nd_lt_fading:         'Ausblenden',
    nd_lt_shadow:         'Schatten',
    nd_lt_yes:            'ja',
    nd_lt_no:             'nein',
    err_theme_load:       'Theme-Fehler: {msg}',
    err_theme_variables:  'Feld "variables" fehlt.',
    // Log-Meldungen
    log_em_init:          '[Emitter] "{name}" initialisiert',
    log_em_init_pending:  ' (Textur ausstehend: "{tex}")',
    log_em_lightning_static: ' [Lightning, statischer Strahl]',
    log_em_error:         '[Emitter] "{name}" Fehler: {msg}',
    log_em_tex_pending:   '(Textur ausstehend: "{tex}")',
    // multipart msg
    log_multi_part:       'Multi-Part-Assembly: "{part}" → "{base}" zusammengeführt',
    log_char_part:        'Charakter-Assembly: "{part}" → "{base}" zusammengeführt',
    log_char_assembly:    'Multi-Part Modell wird geladen...',
    log_char_positioned:  'Charakterteile per Bounding-Box gestapelt',
    log_char_skeleton:    'Basis-Skelett gefunden: {name} — exakte Attachment-Positionen werden verwendet',
    log_char_bone:        'Teil {part} → Knochen {bone} (Z: {z})',
    log_char_robe:        'Robe: {n} Körperteil(e) ausgeblendet ({parts})',
    log_char_robe_anchor: 'Robe "{part}" am Skelett platziert (z-Offset {z})',
    log_char_robe_fit:    'Robe "{part}": keine Helper-Nodes — Offset aus dem Mesh geschätzt (z {z})',
    log_char_robe_skin:   'Geskinnte Robe "{name}" am Skelett angebunden ({n} Node(s))',
    log_char_robe_autoskin: 'Robe "{part}": starres Mesh — Skin-Gewichte aus dem Skelett erzeugt ({n} Vertices)',
    status_2da_loaded:    'parts_robe.2da geladen: {name} ({n} Robe-Zeile(n))',
    log_char_cloak:        'Umhang "{name}" am Skelett angebracht ({n} Node(s))',
    log_char_cloak_noskel: 'Umhang "{name}" übersprungen — Basis-Skelett für das Skinning nötig',
    // Fehlende-Texturen-Report
    tex_missing_none:     'Alle referenzierten Texturen geladen ✓',
    tex_missing_header:   'Fehlende Texturen ({n}) — noch nicht geladen:',
    extra_uv_stage_warn:  '{n} Node(s) nutzen eine zweite UV-Stage (tverts1/2/3) — wird noch nicht gerendert.',
    ref_model_not_loaded: 'Reference-Node „{name}" verweist auf „{ref}" — wird nicht geladen/eingebunden.',
    // Walkmesh
    wok_loaded:           'Walkmesh geladen: {nodes} Node(s), {faces} Face(s).',
    // Placeable Walk Geometry
    pwk_loaded:           'PWK geladen: {nodes} Mesh(es), {faces} Face(s), {iop} Interaktionspunkt(e).',
    pwk_no_geom:          'PWK: keine Geometrie oder Interaktionspunkte gefunden.',
    // Door Walk Geometry
    dwk_loaded:           'DWK geladen: {nodes} Mesh(es), {faces} Face(s), {dp} Türposition(en).',
    dwk_no_geom:          'DWK: keine Geometrie oder Türpositionen gefunden.',
    err_dwk_load:         'DWK „{name}": {msg}',
    // Hot-Reload (Textur-Beobachtung)
    hr_btn_watch:         'Ordner beobachten',
    hr_btn_stop:          'Beobachtung stoppen',
    hr_watching:          'Beobachte: {n} Datei(en)',
    hr_reloaded:          'Hot-Reload: {name} aktualisiert',
    hr_not_supported:     'Hot-Reload erfordert Chrome oder Edge.',
    hr_dir_picked:        '{n} Textur(en) gefunden, Beobachtung aktiv…',
    hr_no_textures:       'Keine Texturdateien im Ordner gefunden.',
    hr_parse_error:       'Hot-Reload Parse-Fehler: {name} — {msg}',
    hr_filled_missing:    '{n} fehlende Textur(en) aus dem Beobachtungsordner geladen.',
    hr_indicator_title:   'Textur wird auf Änderungen beobachtet',
    hr_watching_node:     'Beobachtet: {names}',
    // Set Browser
    btn_set_browser:      '🗃 Set Browser',
    sb_panel_title:       'Set Browser',
    sb_load_btn:          '📂 .set laden',
    sb_filter_ph:         'Tile / Modell filtern…',
    sb_group_all:         'Alle Gruppen',
    sb_tile_count:        '{n} Tiles',
    sb_no_set:            'Keine .set-Datei geladen',
    sb_loaded:            'Set geladen: {name} ({n} Tiles)',
    sb_tile_loaded:       'Tile #{nr} geladen: {model}',
    sb_tile_changed:      'Datei auf Disk geändert — Tile klicken zum Neuladen ({model})',
    sb_tile_unavail:      'MDL nicht im beobachteten Ordner',
    sb_tile_available:    '#{nr} {model} — klicken zum Laden',
    sb_tile_active_tip:   'Geladen: #{nr} {model}',
    sb_read_error:        'Fehler beim Lesen der .set-Datei: {name} — {msg}',
    sb_load_error:        'Fehler beim Laden des Tile-Modells: {model} — {msg}',
    sb_group_loaded:      'Gruppe geladen: {n} Tiles',
    sb_group_empty:       'Keine Tiles der Gruppe im beobachteten Ordner verfügbar',
    sb_group_file_error:      '[Gruppe] Datei nicht lesbar: {name}',
    sb_group_decompile_error: '[Gruppe] Dekompilierungsfehler: {name} — {msg}',
    sb_group_parse_error:     '[Gruppe] Parse-Fehler: {name} — {msg}',
    sb_watch_hint:        '\'Ordner beobachten\' in der Sidebar aktivieren, um Tile-Modelle zu laden.',
    sb_watch_unsupported: 'Watch Folder erfordert Chrome oder Edge.',
    anim_duplicate_name:  'Gleichnamige Animation "{name}" gefunden — die erste Animation bleibt bestehen.',
    // Floating Panel Manager
    fp_float_title:       'Panel ablösen',
    fp_dock_title:        'Panel andocken',
  }
};

// English is the built-in fallback.
const I18N_FALLBACK = I18N_BUNDLE.en;
let LANG = Object.assign({}, I18N_FALLBACK);
let currentLangCode = 'en';

function L(key)       { return LANG[key] || I18N_FALLBACK[key] || key; }
function fmt(key, vars) {
  let s = L(key);
  for (const [k, v] of Object.entries(vars || {})) s = s.split('{'+k+'}').join(v);
  return s;
}

function applyI18n() {
  document.querySelectorAll('[data-i18n]').forEach(el => {
    const val = L(el.getAttribute('data-i18n'));
    if (val) el.textContent = val;
  });
  // Keep dropdown selection synchronized
  const sel = document.getElementById('lang-select');
  if (sel) sel.value = currentLangCode;
}

// Change language — always works (embedded or via fetch)
async function switchLanguage(code) {
  // --- 1. LOAD LANGUAGE DATA ---
  if (I18N_BUNDLE[code]) {
    // A. Embedded language (en / de)
    LANG = Object.assign({}, I18N_FALLBACK, I18N_BUNDLE[code]);
    currentLangCode = code;
  } else {
    // B. External JSON file (for custom translations)
    try {
      const resp = await fetch('lang/' + code + '.json');
      if (!resp.ok) throw new Error(resp.status);
      const data = await resp.json();
      LANG = Object.assign({}, I18N_FALLBACK, data);
      currentLangCode = code;
      
      // Populate dropdown with a new option if it does not already exist.
      const sel = document.getElementById('lang-select');
      if (sel && !sel.querySelector('option[value="' + code + '"]')) {
        const opt = document.createElement('option');
        opt.value = code; opt.textContent = data._meta?.language || code;
        sel.appendChild(opt);
      }
    } catch (e) {
      setStatus(L('status_lang_fallback'));
      return; // Abort on error, do not update UI
    }
  }

  // --- 2. UPDATE UI (Now always reached!) ---
  
  applyI18n(); // Translates static HTML (data-i18n)
  
  // Redraw dynamic UI elements
  if (typeof currentModel !== 'undefined' && currentModel) {
    buildNodeList(currentModel); 
    if (typeof showModelInfo === 'function') {
      showModelInfo(currentModel, window.lastVertCount || 0, window.lastFaceCount || 0);
    }
  }

  // PLT Always rebuild the panel, as it depends on textureCache.
  if (typeof buildPLTPanel === 'function') {
    buildPLTPanel(); // Hier greift nun das L('plt_layer_' + i)
  }
  
  // Update status bar and URL parameters
  setStatus(fmt('status_lang_loaded', { lang: LANG._meta?.language || currentLangCode }));
  const url = new URL(window.location);
  url.searchParams.set('lang', currentLangCode);
  history.replaceState(null, '', url);

  // Re-translate log entries with stored i18n keys
  if (typeof retranslateLog === 'function') retranslateLog();
}

// At startup: Determine language from URL parameter or browser language.
async function loadLanguage() {
  const params = new URLSearchParams(window.location.search);
  let code = params.get('lang');
  // No parameter → Use browser language as a hint (only if embedded)
  if (!code) {
    const browserLang = (navigator.language || 'en').slice(0, 2).toLowerCase();
    code = I18N_BUNDLE[browserLang] ? browserLang : 'en';
  }
  await switchLanguage(code);
}
