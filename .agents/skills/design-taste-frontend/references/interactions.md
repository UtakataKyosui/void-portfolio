# Interactions

The palette command links the dealt part styles. Load each matching part.js once after its markup. Use the page tokens for its frame, labels and controls. Leave the specimen page stylesheet in the gallery.

Keep motion small and short, inside a frame or in answer to a visitor. Set `data-playback="manual"` on extra tab, logo or film parts when two frames could share a viewport or a third would autoplay. Pause loops off screen, give loops over five seconds an in-frame pause control, and show their informative still under reduced motion.

| Part | Where it earns its place | Content needed | Never use for |
|---|---|---|---|
| [demo-loop](https://github.com/Leonxlnx/taste-skill/blob/033b4aa63209158a6a8dd90c8a20bc2e782efbca/skills/taste-skill/assets/motion/parts/demo-loop/demo.html) · [phone](https://github.com/Leonxlnx/taste-skill/blob/033b4aa63209158a6a8dd90c8a20bc2e782efbca/skills/taste-skill/assets/motion/parts/demo-loop/phone.html) | In the dealt hero window or core view | One workflow with a starting state, action and visible result | Invented actions or a page-wide entrance |
| [feature-tabs](https://github.com/Leonxlnx/taste-skill/blob/033b4aa63209158a6a8dd90c8a20bc2e782efbca/skills/taste-skill/assets/motion/parts/feature-tabs/demo.html) | Beside a shared media frame | Two or more features with matching images and labels | Automatic advancement after a manual choice |
| [logo-row](https://github.com/Leonxlnx/taste-skill/blob/033b4aa63209158a6a8dd90c8a20bc2e782efbca/skills/taste-skill/assets/motion/parts/logo-row/demo.html) | A stockist or customer strip | Six or more approved, similarly sized marks | Implied endorsements |
| [accordion](https://github.com/Leonxlnx/taste-skill/blob/033b4aa63209158a6a8dd90c8a20bc2e782efbca/skills/taste-skill/assets/motion/parts/accordion/demo.html) | Specifications and questions | Short headings with independent answers | Hiding the primary offer |
| [nav-highlight](https://github.com/Leonxlnx/taste-skill/blob/033b4aa63209158a6a8dd90c8a20bc2e782efbca/skills/taste-skill/assets/motion/parts/nav-highlight/demo.html) | Desktop navigation | Short destinations and a real group of child links | Sliding the link text |
| [snap-gallery](https://github.com/Leonxlnx/taste-skill/blob/033b4aa63209158a6a8dd90c8a20bc2e782efbca/skills/taste-skill/assets/motion/parts/snap-gallery/demo.html) | A sequence of related plates | Images, captions and meaningful order | A single image |
| [compare](https://github.com/Leonxlnx/taste-skill/blob/033b4aa63209158a6a8dd90c8a20bc2e782efbca/skills/taste-skill/assets/motion/parts/compare/demo.html) | A proofing or editing section | Two registered images at the same scale | Unrelated crops |
| [price-toggle](https://github.com/Leonxlnx/taste-skill/blob/033b4aa63209158a6a8dd90c8a20bc2e782efbca/skills/taste-skill/assets/motion/parts/price-toggle/demo.html) | Beside prices | Both totals, periods and currency | Concealing the annual total |
| [copy-button](https://github.com/Leonxlnx/taste-skill/blob/033b4aa63209158a6a8dd90c8a20bc2e782efbca/skills/taste-skill/assets/motion/parts/copy-button/demo.html) | Beside a reusable value | The exact selectable text | Acknowledging a failed copy |
| [card-light](https://github.com/Leonxlnx/taste-skill/blob/033b4aa63209158a6a8dd90c8a20bc2e782efbca/skills/taste-skill/assets/motion/parts/card-light/demo.html) | A material or product card | A readable card with a destination | A moving ground or touch-only interaction |
| [lightbox](https://github.com/Leonxlnx/taste-skill/blob/033b4aa63209158a6a8dd90c8a20bc2e782efbca/skills/taste-skill/assets/motion/parts/lightbox/demo.html) | A photograph with inspectable detail | A thumbnail, full image and description | Enlarging a low-resolution thumbnail |
| [video-inview](https://github.com/Leonxlnx/taste-skill/blob/033b4aa63209158a6a8dd90c8a20bc2e782efbca/skills/taste-skill/assets/motion/parts/video-inview/demo.html) | A framed process demonstration | A film, representative poster and controls | Autoplay with sound |
| [step-rail](https://github.com/Leonxlnx/taste-skill/blob/033b4aa63209158a6a8dd90c8a20bc2e782efbca/skills/taste-skill/assets/motion/parts/step-rail/demo.html) | A multi-stage reading sequence | A distinct visual for each step | Pinning the narrative on a phone |
| [count-once](https://github.com/Leonxlnx/taste-skill/blob/033b4aa63209158a6a8dd90c8a20bc2e782efbca/skills/taste-skill/assets/motion/parts/count-once/demo.html) | An inventory or results figure | A final value supplied by the brief | Invented counts or extrapolations |
| [menu-sheet](https://github.com/Leonxlnx/taste-skill/blob/033b4aa63209158a6a8dd90c8a20bc2e782efbca/skills/taste-skill/assets/motion/parts/menu-sheet/demo.html) | The mobile header | A short list of working destinations | A second menu covering an open one |
| [form-states](https://github.com/Leonxlnx/taste-skill/blob/033b4aa63209158a6a8dd90c8a20bc2e782efbca/skills/taste-skill/assets/motion/parts/form-states/demo.html) | A real form | Validation, a persistence operation and its outcome | Showing success before saving |

No toys. A count the visitor picks (guests, seats, a party, tickets, nights) is a select or a number field
with its label in the booking or enquiry form, never a slider beside the story (clean-11a item 6; r27
Osteria's private-room guest slider, "a toy", "cut the seat slider"). The section says the figure in
words ("The private room seats up to 14") and its one button opens the form with the choice set. The
gate's `count-slider` FAILs a range input outside a form whose label or section names a count, on any
page but a software page's own instrument (its price by seats).

## How to script a demo loop

Write the finished product state in HTML. Put `data-part="demo-loop"` on the window, keep its authored `.part-frame` inside, and load its local part.js once. The starter mounts its own navigation and forms through system.js. Pick three to five visible changes from the fact sheet. For a time tracker, start the menu-bar timer, tag the entry to its client, then show the invoice. In the demo template set `data-cycle="11000"`. At 1000 ms use `status` on the timer, at 3800 ms use `type` on the client field and at 7200 ms use `row` on the invoice. Use a local `data-target` for each. Hold the result through the end. A `row` or `toast` changes in place, never through a fade: give it `data-start` (its words before the step) and the step swaps them; one without `data-start` is hidden until its step and wipes in at full colour. Put the pause control inside that window.
