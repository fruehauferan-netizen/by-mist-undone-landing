# By Mist Undone — Landing Page (Foundry VTT v14)

## Install
1. Unzip so the folder sits at `Data/modules/by-mist-undone-landing/`.
2. Restart Foundry, open your world, and enable **By Mist Undone — Landing Page** under Manage Modules.
3. On first load the module creates a scene called **By Mist Undone — Landing**. Activate it.

## How the cast fills in
- By default every **Character** actor owned by or assigned to a player shows up. Change this in Configure Settings → Module Settings → *Who appears in the cast*. You can show all Characters or every actor in a named folder.
- Cards update live when actors are added, renamed, re-portraited, or deleted, and when class levels change.
- An actor with no portrait gets a hooded silhouette until you give it art.
- **At the Threshold** shows at 0 HP. **Crossed into the Mist** shows when the actor has the Dead status or 3 failed death saves.
- Clicking a card opens that character's sheet for anyone allowed to see it: the GM, the character's owner, or players you've given Limited/Observer permission. Anyone else sees the portrait instead. To let everyone open every character's sheet, set each character's Default ownership to Observer.

## Online / offline
A card glows with warm hearth-light and its sun rosette turns while that player is logged in. When they log out, the card fades into a drifting green ghost. This updates the moment players connect or disconnect.

## Player colours
Each online card glows in its player's Foundry colour. The colour also fills the inlay stripes, the braid backing and the portrait ring, and colours the player's name. A player changes their colour in their User Configuration. Cards with no player keep the default gold and wine.

## Dead characters
A character marked Dead in Foundry (the Dead status, or three failed death saves) is shown as:
- **Snuffed lamps**: all five lamps go dark, with a thread of smoke rising from each wick.
- **A white shroud**: a mourning cloth draped over the top half of the card. For online players it ripples and billows to the right in the wind.
- **Cut cords**: the cords are severed, frayed stubs hang from the knots and the cut tails hang still below.
- **A cracked coin**: the crest's gold coin is tarnished dark and split top to bottom.
Everything on a dead card drains to grey (wood, crest, lamps, braid gold, nameplate) except the accent colour, which turns fully ghost-fire green: the portrait ring, the braid inlay and the cords.

## Ghost-light
Once Integrity drops below 0, the green flames light the card: a teal-to-green glow rises up the portrait and spills onto the wood, the braid and the top of the nameplate. It grows stronger with every point lost. The player's colour (portrait frame, braid, cords and card glow) is slowly corrupted toward the same green, and a green halo gathers around the talisman. Offline and dead cards don't show it.

## Reduced effects (slow computers)
Each player can switch this on for their own computer only: **Game Settings → Configure Settings → By Mist Undone → Reduced effects**. It's off by default.
With it on, the landing page is frozen and drawn the cheap way (no blend modes, blur or shadow filters, which Firefox in particular is slow at): a still mist picture instead of the video, steady flames and glows, still cords, nothing floating, pulsing or fading, and cards don't react when the mouse is over them. Everything looks the same, it just doesn't move. Integrity colours still change as usual.

Each time Foundry loads, a window asks whether to use Full or Reduced effects on that computer. Tick *Don't ask again* to stop it; turn it back on with *Ask about reduced effects at start-up* in module settings.

## Integrity (soul lamps)
Each card has a row of brass soul lamps under the portrait. Every character starts at 5 Integrity.
- Each point of Integrity is a lit orange flame. Spent points are burnt-out lamps.
- At 0 every lamp is out.
- −1 to −5: the lamps relight one by one with pale teal ghost fire.
- −6 to −15: all five burn and grow steadily creepier. The fire drifts from teal to sickly green, the flames get taller and wilder and lean toward the mist, and their light creeps up the portrait. From −10, hollow ghost faces surface in the fire, more often the lower it goes. It peaks at −15.
- Integrity runs from −15 to +5. It can't go past either end.
- Reaching −15 marks the character Dead (Foundry's Dead status on their token and sheet). Pressing + from −15 removes Dead and sets Integrity back to −14.
- Everyone sees every character's lamps. Nobody sees a number, except the GM: a small brass tag with the exact value appears while the GM's pointer is on − or +.
- Only the GM can change it: hover a card's lamps and use the − and + buttons. From a macro you can also run
  `game.modules.get("by-mist-undone-landing").api.setIntegrity(actor, value)`.

## Nameplate engraving
Pick an ornament engraved into the gold nameplate under Module Settings → *Nameplate engraving*: Corner flourishes (the default), Double rule with lotus marks, Vine border, Knotwork border, or None.

## Talisman cords
Two silk cords with gold knots and tassels hang from each card and stream to the right as if the mist is blowing them. They take the player's colour. Turn them off with *Talisman cords* in module settings.

## Card tops and symbols
By default every character gets their own carved top and gold medallion, picked at random. Nobody in the cast shares one until all of them are taken.
- The pick is saved on the actor, so it stays the same between sessions.
- **GM: right-click a card** to re-roll that character's top and symbol.
- Tops: Church Gable, Prasat Spire, Rosette Arch, Svan Battlement, Upswept Eaves, Twin Peaks, Three-Point Crown. Each is carved like real joinery: a raised frame, a sunken panel with a cut groove, a turned wooden boss holding the gold coin, turned finials, and a moulded cornice.
- Symbols: by default the coin shows the character's class: Barbarian axe, Bard lyre, Cleric sun, Druid oak leaf, Fighter crossed swords, Monk lotus, Paladin shield, Ranger bow, Rogue dagger, Sorcerer flame, Warlock eye, Wizard spellbook, Artificer gear. Multiclass characters show their highest-level class. Characters without a class get a random motif (Borjgali Sun, Lotus, Colchian Stag, Ram Horns, Naga Hood, Grapevine, Tree of Life, Solomon's Knot, Mist Triskele).
- Each symbol is raised out of a gold coin set into the carved top. The carved tops overhang the card edges like a cornice.
- To give everyone the same top or symbol, change *Card top* / *Card symbol* in module settings.

## Portraits
The *Portrait finish* setting gives portraits a texture: **Ink on beige paper** (the default) turns the art into black-and-white ink on beige paper. **Painted on wood** lets the grain show through. **Talisman** inks the art in dark red-brown on golden-yellow paper and adds a red seal stamp carrying the character's symbol. **None** shows the original image. Paper and Talisman work best with art on a light or mid-tone background; very dark art comes out mostly ink.

The ink-on-paper look is worked out once per portrait when the landing page loads and shown as a plain image, so it costs nothing to keep on screen. Art hosted on another website can't be processed this way and keeps the live effect.

Portraits are always shown square and cropped to the centre. Crop each character's art to a square first so nothing important gets cut off.

## Square portraits
Portraits on the cards are square, so the module keeps Character portraits square.
- When someone sets a portrait that isn't square on a Character, a crop window opens for them. They drag the square over the face (scroll or drag the corner to resize) and click **Crop & save**. The square image is saved to `Data/bmu-portraits/<world>/` and becomes the portrait.
- **Cancel** puts the previous portrait back.
- Players without Foundry's *Upload New Files* permission can still crop: their browser sends the square to the GM's browser, which saves it. A GM has to be logged in for that; otherwise the player gets a message and the portrait stays as it is.
- Turn it off with *Square portrait crop* in module settings.

## Customising
- **Background**: a looping mist video by default. You can pick any other image or video in module settings, or clear the setting to use the built-in drifting fog instead.
- **Title**: module settings.
- **Other scenes**: right-click any scene in the Scenes sidebar and choose **Toggle Landing Page**.
