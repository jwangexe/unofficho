# Calculations: flowchart Blocks view

## Why
A user found the chips unintuitive. The author wants the working to look like a Scratch-style
workspace: separate blocks dragged around freely, joined by arrows from one block's output to
another block's input. Nesting blocks inside blocks was tried in Scratch and rejected as cluttered.

## What
Replaces the earlier Blocks view (a vertical stack of steps with arrows in the margin). The Chips
view is unchanged. The Blocks/Chips choice stays in the question header and is remembered.

- **Workspace:** a canvas (pan with a finger or mouse, zoom with the controls or a pinch). Blocks
  are dragged anywhere.
- **Givens** are small blocks with an output, like Scratch variables. **Constants** can be added from
  the palette.
- **Formula blocks** are one line shaped like the equation, the unknown on the left in a dropdown:
  `[p ▾] = nRT/V`, then one gap per input (`n ( )  T ( )  V ( )`), like the author's own Scratch block.
  Choosing another unknown rearranges the block in place.
- **Maths blocks** (+ − × ÷ ln log eˣ 10ˣ xⁿ ×ν convert) have gaps the same way.
- **Arrows:** drag from an output to a gap (or tap one, then the other). Drag an arrow's end to
  another gap to move it; drop it on empty canvas to remove it. Smooth curves that re-route as
  blocks move; no hand-placed bend points.
- **Live values:** a block computes as soon as every gap is connected and shows its value on its
  output. Changing anything upstream recalculates everything downstream. A gap given the wrong kind
  of quantity shows why.
- **Answer block:** connect a block to it, then Submit. The answer is checked as in the Chips view
  (all values on the canvas count as intermediate results for the diagnosis).
- **Deleting:** ✕ on a block (and the Delete key).

## Approaches
1. **React Flow (@xyflow/react) — chosen.** Pan, zoom, drag, ports, arrows, reconnecting and touch
   come with it; only the blocks and the maths are ours. If the author finds it not good enough,
   approach 2 replaces it.
2. Our own canvas, extending the earlier Blocks code: no dependency, but panning, touch and arrow
   reconnection by hand.
3. Blockly: heavy and built around nesting. Rejected.

## Left out of the first version (builder's calls)
- Formulas over any number of species (ICE tables) and the Table: use the Chips view.
- Weighted sum (Hess's law): use Add/Subtract/×ν, or the Chips view.
- Keyboard-only wiring: the Chips view is the keyboard route.
- Work does not carry between the Chips and Blocks views.
