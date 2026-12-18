# NWN MDL Viewer – Benutzeranleitung (Deutsch)

Diese Anleitung erklärt die Verwendung des **NWN MDL Viewers** für Neverwinter Nights 1: Enhanced Edition. Sie richtet sich an Anwender, die Modelle im Browser laden, ansehen und untersuchen möchten.

> **Live-Version:** [dunahan.github.io/nwn_mdl_webviewer](https://dunahan.github.io/nwn_mdl_webviewer/)  
> **Projekt und Quellcode:** [github.com/dunahan/nwn_mdl_webviewer](https://github.com/dunahan/nwn_mdl_webviewer)

Die Bilder in dieser Anleitung sind **Screenshots des tatsächlich laufenden NWN MDL Viewers**, die aus einer realen Anwendungssitzung stammen. Die Oberfläche ist auf den Screenshots auf Englisch eingestellt; bei Auswahl der deutschen Oberfläche können Beschriftungen entsprechend übersetzt sein. Die Aufnahmen zeigen konkrete Zustände und können sich bei späteren Programmversionen geringfügig unterscheiden.

## Inhalt

- [1. Schnellstart](#1-schnellstart)
- [2. Dateien vorbereiten und laden](#2-dateien-vorbereiten-und-laden)
- [3. Die Oberfläche im Überblick](#3-die-oberfläche-im-überblick)
- [4. Kamera und Darstellung](#4-kamera-und-darstellung)
- [5. Szenen-Graph und Node Inspector](#5-szenen-graph-und-node-inspector)
- [6. Animationen abspielen](#6-animationen-abspielen)
- [7. PLT-Farben anpassen](#7-plt-farben-anpassen)
- [8. Texturen und Materialien](#8-texturen-und-materialien)
- [9. Walkmeshes anzeigen](#9-walkmeshes-anzeigen)
- [10. Tilesets mit dem Set Browser ansehen](#10-tilesets-mit-dem-set-browser-ansehen)
- [11. Texture Hot-Reload verwenden](#11-texture-hot-reload-verwenden)
- [12. Sprache und Theme wechseln](#12-sprache-und-theme-wechseln)
- [13. Fehlerdiagnose](#13-fehlerdiagnose)
- [14. Unterstützte Dateiformate und Grenzen](#14-unterstützte-dateiformate-und-grenzen)

---

## 1. Schnellstart

Am einfachsten verwendest Du den Viewer direkt über GitHub Pages:

1. Öffne [https://dunahan.github.io/nwn_mdl_webviewer/](https://dunahan.github.io/nwn_mdl_webviewer/).
2. Warte, bis die Oberfläche vollständig geladen ist.
3. Ziehe eine `.mdl`-Datei auf die markierte Ablagefläche oder klicke dort, um Dateien auszuwählen.
4. Füge möglichst auch die zum Modell gehörenden Texturen hinzu.
5. Drehe und zoome das Modell mit der Maus.

![Der NWN MDL Viewer direkt nach dem Öffnen, bevor ein Modell geladen wurde](images/screenshots/01-empty-viewer.jpg)

*Abbildung: Das initiale Viewer-Fenster. Die Dateiablage befindet sich links in der Seitenleiste; der Hauptbereich ist bereit, ein Modell anzuzeigen.*

Eine Installation und ein lokaler Webserver sind für die normale Browser-Verwendung nicht erforderlich. Der Viewer kann auch binäre, kompilierte `.mdl`-Dateien direkt im Browser dekompilieren.

### Alternative: lokale Verwendung

Auf der GitHub-Seite des Projekts findest Du unter **Releases** eine herunterladbare Standalone-Datei `nwn_mdl_webviewer.html`. Lade sie herunter und öffne sie in einem aktuellen Browser. Für den normalen Betrieb ist die Release-Datei der einfachste lokale Weg.

> **Hinweis:** Wenn Du den Quellcode selbst baust, gelten zusätzliche Build-Schritte aus der Projekt-README. Diese sind für die normale Bedienung nicht nötig.

## 2. Dateien vorbereiten und laden

### Welche Dateien brauche ich?

Für eine möglichst vollständige Darstellung solltest Du die Modell-Datei und die dazugehörigen Ressourcen gemeinsam laden:

| Datei | Zweck |
|---|---|
| `.mdl` | Das 3D-Modell. ASCII- und Binärformat werden unterstützt. |
| `.tga`, `.dds`, `.png`, `.jpg` | Bildtexturen des Modells. |
| `.plt` | BioWare-Palette-Textur, z. B. für einfärbbare Charakterteile. |
| `.mtr` | Enhanced-Edition-Materialdefinition mit zusätzlichen Textur-Slots. |
| `.txi` | Textur-Metadaten, beispielsweise für Transparenz oder Animation. |
| `.wok` | Walkmesh eines Gebiets. |
| `.pwk` | Walkmesh eines Placeables. |
| `.dwk` | Walkmesh einer Tür. |
| `.set` | Tileset-Definition für den Set Browser. |
| `parts_robe.2da` | Optionale Zuordnung, welche Körperteile von einer Robe verdeckt werden. |

Du kannst mehrere Dateien gleichzeitig auswählen oder gemeinsam in den Viewer ziehen. Das ist besonders wichtig, wenn ein Modell aus mehreren Teilen besteht.

### Einzelmodell laden

1. Lege die `.mdl`-Datei und vorhandene Texturen in einem Ordner bereit.
2. Ziehe alle benötigten Dateien gemeinsam auf die Ablagefläche links oder direkt auf den 3D-Bereich.
3. Alternativ klickst Du auf **„MDL + Texturen ablegen“** und markierst die Dateien im Dateiauswahldialog.
4. Warte, bis die Statuszeile meldet, dass das Modell geladen wurde.

![Die Ablagefläche des Viewers zum Laden von MDL-Dateien und Texturen](images/screenshots/02-file-drop-zone.jpg)

*Abbildung: Die tatsächliche Dateiablage. Du kannst sie anklicken, um den Dateiauswahldialog zu öffnen, oder mehrere Dateien gemeinsam darauf ziehen.*

### Binäre MDL-Dateien

Du musst binäre, kompilierte `.mdl`-Dateien nicht vorher mit einem externen Tool umwandeln. Der Viewer erkennt das Format und startet die Dekomprimierung bzw. Dekompilierung im Browser. Währenddessen erscheint ein Fortschrittsfenster mit Dateiname und Abbrechen-Schaltfläche.

### Charaktere und mehrteilige Modelle

Charaktere bestehen häufig aus mehreren MDL-Dateien, zum Beispiel Körperteilen, Kleidung, Umhängen oder Ausrüstung. Ziehe die zusammengehörenden Teile möglichst **in einem Schritt** in den Viewer. Der Viewer versucht, die Teile automatisch zusammenzusetzen.

Für korrekt positionierte und animierbare Charakterteile wird das passende Basisskelett benötigt. Je nach Modell können außerdem Supermodel-Dateien erforderlich sein. Wenn eine benötigte Supermodel-Datei fehlt, weist der Viewer im Log darauf hin. Lade die genannte Datei zusätzlich nach.

**Tipp:** Wenn ein Charakter nur teilweise erscheint oder sich nicht wie erwartet bewegt, kontrolliere zuerst, ob alle zusammengehörigen MDL-Dateien und das Basisskelett geladen wurden.

## 3. Die Oberfläche im Überblick

Die Oberfläche besteht im Wesentlichen aus der linken Seitenleiste und dem großen 3D-Viewport. Der folgende Screenshot zeigt den Viewer mit einem geladenen Charaktermodell sowie geöffneter Texturübersicht und Szenen-Graph.

![NWN MDL Viewer mit geladenem Drachenmodell, Seitenleiste, Texturliste, Szenen-Graph und 3D-Viewport](images/screenshots/03-model-loaded.jpg)

*Abbildung: Der laufende Viewer nach dem Laden eines mehrteiligen Charaktermodells. In der Seitenleiste befinden sich Modellinformationen und Szenen-Graph; im 3D-Viewport wird das zusammengesetzte Modell angezeigt.*

| Bereich | Funktion |
|---|---|
| Sprache und Theme | Zwischen Deutsch/Englisch und den verfügbaren Designs wechseln. |
| Dateiablage | MDL-Dateien und zugehörige Ressourcen laden. |
| Texturen | Übersicht über erkannte bzw. geladene Texturen. |
| Szenen-Graph | Hierarchie der Modell-Nodes anzeigen und einzelne Nodes ein-/ausblenden. |
| Animationen | Animation auswählen, abspielen, pausieren und die Abspielgeschwindigkeit ändern. |
| PLT Layers | Farbpaletten-Ebenen von PLT-Texturen anpassen. |
| Darstellung | Beleuchtung, Gitterlinien, Transparenz, Raster, Boden, Achsen und weitere Hilfen steuern. |
| 3D-Viewport | Das Modell betrachten, drehen, zoomen und verschieben. |
| Status und Log | Ladefortschritt, Hinweise, Warnungen und Fehler einsehen. |

Die Seitenleiste lässt sich über die Schaltfläche am linken Rand ein- und ausblenden. So steht bei Bedarf mehr Platz für die 3D-Ansicht zur Verfügung.

![Der Viewer mit eingeklappter Seitenleiste und vergrößertem 3D-Viewport](images/screenshots/04-collapsed-sidebar.jpg)

*Abbildung: Die eingeklappte Seitenleiste gibt mehr Platz für den 3D-Viewport frei.*

## 4. Kamera und Darstellung

### Kamera bedienen

| Aktion | Bedienung |
|---|---|
| Modell drehen (Orbit) | Linke Maustaste gedrückt halten und ziehen. |
| Vergrößern / verkleinern | Mausrad drehen. |
| Ansicht verschieben (Pan) | Mittlere oder rechte Maustaste gedrückt halten und ziehen. |
| Ansicht zurücksetzen | Schaltfläche **„↺ Kam“** bzw. **„Reset Camera“** in der Seitenleiste. |

Bei Touch-Geräten werden Pinch-Zoom sowie Ein- und Zwei-Finger-Bewegungen unterstützt.

### Darstellungsoptionen

- **Gitterlinien / Wireframe:** Blendet die Drahtgitterdarstellung ein. Der Regler bestimmt ihre Deckkraft.
- **Beleuchtung / Lighting:** Erhöht oder verringert die Beleuchtungsintensität.
- **Mesh:** Steuert die globale Transparenz der Modell-Geometrie.
- **Glätten / Smoothing:** Schaltet zwischen glatter und flacher Darstellung der Flächennormalen um.
- **Raster / Grid:** Blendet das Bodenraster ein oder aus.
- **Boden / Floor:** Schaltet die Bodenfläche ein oder aus.
- **Achsen / Axes:** Zeigt die Weltachsen an.
- **BBox:** Blendet die Begrenzungsbox des Modells ein.
- **Rotation / Rotate:** Lässt das Modell automatisch rotieren.
- **Skelett / Skeleton:** Zeigt bei passenden Modellen das Skelett bzw. die Knochenstruktur an.

Die Schaltflächen sind Umschalter: Ein erneuter Klick deaktiviert die jeweilige Option wieder.

## 5. Szenen-Graph und Node Inspector

Der Szenen-Graph listet die einzelnen Bestandteile eines Modells hierarchisch auf. Je nach Modelltyp findest Du dort beispielsweise Mesh-, Skin-, Dummy-, Emitter-, Licht- und Walkmesh-Nodes.

### Nodes ein- und ausblenden

- Klicke auf das Sichtbarkeitssymbol links neben einem Node, um ihn in der 3D-Ansicht ein- oder auszublenden.
- **Alles / All** aktiviert alle Nodes.
- **Nichts / None** blendet alle Nodes aus.
- Die Typ-Schaltflächen **MESH**, **SKIN**, **DUMMY**, **EMIT**, **LIGHT**, **AABB** und **DANG** schalten alle Nodes des jeweiligen Typs gemeinsam um.

### Node Inspector öffnen

Klicke auf den Namen eines Nodes im Szenen-Graph. Dadurch wird der Node ausgewählt und das Fenster **Node Inspector** geöffnet. Es zeigt – abhängig vom Node-Typ – Eigenschaften wie Typ, übergeordneten Node, Vertex- und Face-Anzahl, Textur/Bitmap, Position sowie Material- und Beleuchtungswerte.

![Node Inspector mit dem Mesh BADGER THORAX und seinen Eigenschaften](images/screenshots/12-node-inspector.webp)

*Das Beispiel zeigt das ausgewählte Mesh `BADGER THORAX`. Der Inspector meldet unter anderem den Typ (`trimesh`), den Parent-Node, Vertex- und Face-Anzahl, die Bitmap (`c_badger`), Position, Diffuse-Farbe und Alpha-Wert. Das ausgewählte Mesh ist im 3D-Viewport hervorgehoben.*

Alternativ kannst Du im 3D-Viewport mit **Strg+Klick** (macOS: **Cmd+Klick**) direkt ein Mesh auswählen. Das ausgewählte Mesh wird hervorgehoben. Mit Strg-/Cmd-Klick auf eine freie Stelle kannst Du die Auswahl wieder aufheben.

Das Inspector-Fenster kann verschoben und in seiner Darstellungsgröße angepasst werden.


## 6. Animationen abspielen

Wenn das geladene Modell Animationsdaten enthält, findest Du sie im Bereich **Animationen / Animations**.

1. Öffne bei Bedarf den Bereich **Animationen** in der Seitenleiste.
2. Wähle im Auswahlfeld die gewünschte Animation.
3. Klicke auf **▶**, um die Animation zu starten bzw. zu pausieren.
4. Ziehe den Zeitregler, um direkt zu einer bestimmten Stelle zu springen.
5. Wähle eine Abspielgeschwindigkeit: **¼×**, **½×**, **1×** oder **2×**.

Animationen eines benötigten Supermodels können zusammen mit dem Basisskelett verwendet werden. Fehlt eine benötigte Supermodel-Datei, wird dies im Log vermerkt.

### Animationsfenster verschieben

Über das Symbol **⇱** im Kopf des Animationsbereichs kannst Du das Panel aus der Seitenleiste lösen und als frei positionierbares Fenster anzeigen. Mit **⇲** wird es wieder angedockt. Die Position und der angedockte Zustand werden im Browser gespeichert.

![Das abgekoppelte Animationsfenster mit Animationsauswahl, Wiedergabesteuerung, Zeitleiste und Geschwindigkeitswahl](images/screenshots/05-floating-animation-panel.jpg)

*Abbildung: Das aus der Seitenleiste gelöste Animationsfenster.*

## 7. PLT-Farben anpassen

PLT-Dateien sind BioWare-Palette-Texturen. Sie enthalten mehrere unabhängig einfärbbare Ebenen, die vor allem bei NWN-Charakteren verwendet werden.

Lade die passende `.plt`-Datei zusammen mit dem Modell. Im Bereich **PLT Layers** kannst Du die verfügbaren Ebenen anpassen. Dazu gehören:

| Ebene | Bedeutung |
|---|---|
| Skin | Haut |
| Hair | Haare |
| Metal 1 / Metal 2 | Metall-Farbkanäle |
| Cloth 1 / Cloth 2 | Stoff-Farbkanäle |
| Leather 1 / Leather 2 | Leder-Farbkanäle |
| Tattoo 1 / Tattoo 2 | Tätowierungs-Farbkanäle |

Die Farbwahl wird auf die betroffenen Modellteile angewendet. Je nach Modell und verwendeter PLT-Textur sind nicht alle Ebenen sichtbar oder belegt.

![Das abgekoppelte PLT-Layers-Panel mit den verfügbaren Farb-Ebenen eines Modellteils](images/screenshots/06-plt-layers.jpg)

*Abbildung: Das PLT-Layers-Panel. Der Screenshot zeigt die für das ausgewählte Charakterteil verfügbaren Palette-Ebenen.*

Auch das PLT-Panel kann über **⇱** aus der Seitenleiste gelöst und mit **⇲** wieder angedockt werden.

## 8. Texturen und Materialien

Der Viewer unterstützt unter anderem TGA-, DDS-, PNG- und JPG-Bildtexturen. Zusätzlich kann er PLT-Paletten, MTR-Materialdefinitionen und TXI-Metadaten verarbeiten.

Nach dem Laden findest Du erkannte Texturen im Bereich **Texturen**. MTR-Materialien können mehrere Slots verwenden, beispielsweise für Diffuse-, Normal-, Specular-, Roughness-, Height- und Emissive-Texturen.

Bei MTR-Slots werden Statussymbole verwendet:

| Symbol | Bedeutung |
|---|---|
| ✓ | Die referenzierte Textur wurde geladen. |
| ? | Der Slot verweist auf eine Textur, die nicht geladen wurde. |
| — | Für diesen Slot ist keine Textur definiert. |

Fehlende Texturen lassen sich häufig beheben, indem Du die passenden Bilddateien zusätzlich in den Viewer ziehst. Prüfe bei Bedarf auch das Log am unteren Rand.

## 9. Walkmeshes anzeigen

Walkmeshes beschreiben begehbare Flächen bzw. Kollisions- und Interaktionsgeometrie. Der Viewer unterstützt drei Varianten:

| Datei | Verwendung | Schaltfläche |
|---|---|---|
| `.wok` | Area-Walkmesh | **Walkmesh** |
| `.pwk` | Placeable-Walkmesh | **PWK** |
| `.dwk` | Door-Walkmesh | **DWK** |

Lade die jeweilige Datei zusammen mit dem Modell. Sobald ein passender Walkmesh-Datensatz vorhanden ist, wird die zugehörige Schaltfläche aktiviert. Über die Schaltfläche kannst Du die Anzeige ein- und ausschalten.

Für WOK-, PWK- und DWK-Geometrien steht außerdem das Farbfeld-Symbol **🎨** im 3D-Bereich zur Verfügung. Dort können die Farben der Oberflächen bzw. Bereiche angepasst werden.

Bei Türen kannst Du zwischen den Zuständen **Geschlossen**, **Auf 1** und **Auf 2** wechseln. Mit dem Pinnadel-Symbol neben PWK, DWK bzw. Walkmesh kannst Du die jeweilige Darstellung beim Laden eines anderen Modells beibehalten.

## 10. Tilesets mit dem Set Browser ansehen

Der **Set Browser** kann die INI-artige `.set`-Definition eines NWN-Tilesets einlesen und die darin beschriebenen Tiles durchsuchen.

1. Aktiviere zuerst **Ordner beobachten** (siehe [Texture Hot-Reload](#11-texture-hot-reload-verwenden)).
2. Klicke in der Seitenleiste auf **Set Browser**.
3. Wähle im geöffneten Panel **.set laden** und öffne die gewünschte `.set`-Datei.
4. Verwende das Suchfeld, um Tiles bzw. Modellnamen zu filtern.
5. Wähle bei Bedarf eine Gruppe im Gruppen-Auswahlfeld.
6. Klicke auf ein verfügbares Tile, um dessen MDL zu laden. Eine Gruppe kann – sofern ihre MDL-Dateien im beobachteten Ordner vorhanden sind – gemeinsam geladen werden.

Der Browser zeigt an, ob ein Tile verfügbar oder bereits geladen ist. Wenn eine Datei auf der Festplatte geändert wurde, kann das betroffene Tile zum erneuten Laden markiert werden.

![Der Set Browser mit den Tiles eines geladenen Tilesets und der zugehörigen 3D-Geometrie](images/screenshots/09-set-browser-tiles.jpg)

*Abbildung: Der Set Browser in der Kachelansicht. Im Screenshot ist außerdem die Ordnerüberwachung aktiv; die Verfügbarkeit der Tiles hängt von den Dateien im überwachten Ordner ab.*

![Eine gemeinsam geladene Tile-Gruppe im 3D-Viewport und die dazu ausgewählte Gruppe im Set Browser](images/screenshots/10-set-browser-group.jpg)

*Abbildung: Eine gemeinsam geladene Tile-Gruppe. Der Viewer zeigt die kombinierte Geometrie und meldet das Laden der Gruppe im Log.*

> **Wichtig:** Der Set Browser benötigt die passenden MDL-Dateien in dem zuvor ausgewählten überwachten Ordner. Das Laden der `.set`-Datei allein reicht nicht aus, um fehlende Tile-Modelle zu rekonstruieren.

## 11. Texture Hot-Reload verwenden

Mit **Ordner beobachten / Watch Folder** kann der Viewer einen lokalen Ordner überwachen. Wenn sich dort Texturen ändern, lädt er sie erneut und aktualisiert die betroffenen Materialien, ohne dass Du das Modell neu laden musst.

1. Lade zunächst ein Modell.
2. Klicke auf **Ordner beobachten / Watch Folder**.
3. Wähle den Ordner aus, in dem die Texturen (und bei Verwendung des Set Browsers auch die Tile-MDLs) liegen.
4. Erteile dem Browser die angefragte Berechtigung für den Ordner.
5. Bearbeite eine Textur extern und speichere die Datei. Der Viewer erkennt die Änderung und aktualisiert die Szene.
6. Beende die Überwachung über **Beobachtung stoppen / Stop Watching**.

Der Watch Folder kann außerdem fehlende Texturen aus dem ausgewählten Ordner nachladen.

**Browser-Unterstützung:** Die benötigte File System Access API wird im Browserbetrieb von Chrome und Edge unterstützt. In Firefox steht diese Funktion nicht zur Verfügung. Die separate Tauri-Desktop-App bietet ebenfalls eine native Ordnerauswahl.

## 12. Sprache und Theme wechseln

Oben in der Seitenleiste befinden sich zwei Auswahlfelder:

- **Sprache:** Wähle **Deutsch** oder **English**. Die Oberfläche wird direkt umgestellt.
- **Theme:** Wähle **Default** oder **High Contrast**. Über **Custom…** kannst Du eine eigene JSON-Theme-Datei laden.

Ein geladenes Custom-Theme wird im Browser gespeichert und bei einem späteren Besuch in demselben Browser wiederhergestellt, sofern dessen Website-Daten nicht gelöscht wurden.

![Das Sprach-Auswahlfeld mit Englisch und Deutsch](images/screenshots/07-language-menu.jpg)

*Abbildung: Die Sprachauswahl.*

![Das Theme-Auswahlfeld mit Default, High Contrast und Custom](images/screenshots/11-theme-menu.jpg)

*Abbildung: Die Theme-Auswahl mit den verfügbaren Optionen.*

## 13. Fehlerdiagnose

| Problem | Mögliche Ursache und Lösung |
|---|---|
| Viewer startet nicht | Der Browser oder Grafiktreiber unterstützt möglicherweise WebGL 2 nicht. Öffne `diagnose.html` aus dem Repository, um die Voraussetzungen prüfen zu lassen. |
| Modell wird nicht angezeigt | Prüfe die Statuszeile und das Log. Stelle sicher, dass eine gültige `.mdl`-Datei geladen wurde. |
| Modell wirkt unvollständig | Bei Charakteren können weitere Körperteile, ein Basisskelett oder Supermodel-Dateien fehlen. Lade die benötigten Dateien gemeinsam bzw. zusätzlich. |
| Texturen fehlen | Lade passende TGA-/DDS-/PNG-/JPG-Dateien nach. Bei MTR-Modellen zeigt der Node Inspector den Status der einzelnen Textur-Slots. |
| Oberfläche wirkt zu kantig oder Flächen erscheinen ungewohnt | Schalte **Glätten / Smoothing** um und prüfe die Darstellung erneut. Einige NWN-Modelle nutzen spezielle doppelseitige Materialien. |
| Watch Folder oder Set Browser nicht verfügbar | Verwende Chrome oder Edge oder die Desktop-App. In Firefox steht die benötigte Browser-API nicht zur Verfügung. |
| Animation ist nicht vorhanden | Nicht jedes Modell enthält eigene Animationen. Bei Charakteren kann außerdem das Basisskelett bzw. Supermodel fehlen. |

### Das Log öffnen

Unten im Viewer befindet sich die Statuszeile. Klicke auf das kleine Dreieck bzw. die Log-Schaltfläche, um das Log ein- oder auszublenden. Ein Fehler öffnet das Log automatisch; Warnungen werden zusätzlich über den Zähler signalisiert.

![Das Log-Panel des Viewers mit Informationsmeldungen und Warnungen](images/screenshots/08-error-log.jpg)

*Abbildung: Das Log-Panel. Meldungen zu fehlenden Texturen oder benötigten Supermodel-Dateien helfen bei der Diagnose unvollständig geladener Modelle.*

## 14. Unterstützte Dateiformate und Grenzen

### Unterstützte Dateiformate

| Format | Unterstützung |
|---|---|
| `.mdl` | ASCII- und Binär-MDL; Binärdateien werden im Browser dekompiliert. |
| `.tga` | TGA-Texturen (unterstützte Bildtypen 2, 3, 10 und 11). |
| `.dds` | DDS-Texturen einschließlich DXT- und ATI1/ATI2-Varianten. |
| `.png`, `.jpg` | Standard-Bildtexturen. |
| `.plt` | BioWare Palette Texture mit zehn Farb-Ebenen. |
| `.mtr` | Enhanced-Edition-Materialdefinitionen. |
| `.txi` | Textur-Metadaten und bestimmte prozedurale/animierte Effekte. |
| `.wok`, `.pwk`, `.dwk` | Area-, Placeable- und Door-Walkmeshes. |
| `.set` | Tileset-Definitionen und Gruppenzuordnungen. |
| `.2da` | `parts_robe.2da` zur Zuordnung verdeckter Körperteile. Andere 2DA-Dateien werden ignoriert. |

### Bekannte Einschränkungen

- Nicht jede Modellvariante und jeder Sonderfall wurde getestet; einzelne Darstellungsfehler sind möglich.
- Sekundäre UV-Kanäle (`tverts1`/`tverts2`/`tverts3`) werden erkannt, aber derzeit nicht gerendert.
- `reference`-Nodes werden erkannt und markiert; das referenzierte Untermodell wird nicht automatisch in die Szene geladen.
- Supermodel-Verweise werden nicht automatisch aus beliebigen externen Dateien nachgeladen. Benötigte Dateien müssen zusätzlich bereitgestellt werden.
- Ein Export nach glTF oder OBJ ist derzeit nicht implementiert.

---

## Weiterführende Links

- [Live Viewer](https://dunahan.github.io/nwn_mdl_webviewer/)
- [GitHub Repository](https://github.com/dunahan/nwn_mdl_webviewer)
- [Releases herunterladen](https://github.com/dunahan/nwn_mdl_webviewer/releases)
- [Desktop-Version (Tauri)](https://github.com/dunahan/nwn_mdl_viewer_tauri)
- [CleanModels EE](https://github.com/plenarius/cleanmodels)

*Diese Anleitung beschreibt die Bedienung des Viewers. Sie ist keine Referenz zur internen MDL-Dateistruktur oder zum Build-Prozess des Projekts.*
