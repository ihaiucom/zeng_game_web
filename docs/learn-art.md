# 宝宝识物的美术素材

本游戏使用内置图像生成工具创作。[大厅封面](../public/art/learn.webp)和[草地背景](../public/art/learn/garden.webp)是独立图片。两套[图卡](../public/art/learn/)使用透明 WebP，每页一张图集。实物风格为生成的写实图片。

文件名由可选的 `real-` 前缀、分类和从 0 开始的页码组成。每张图集宽 768 像素，每格 256 像素。前两行放六个完整图标，后两行放果蔬切面或动物的第二个动作。动物第 2 页起使用前两行和分组动作。分类、名称、动作和介绍见 [picture-book.ts](../src/picture-book.ts)。

原稿中的水果第 1 页用单独生成的完整西瓜替换了第 5 格的西瓜片。制作用 Sharp 根据透明通道分离图标，保留比例居中排版，转换为 WebP。

## 封面和首屏插画提示词

### fruit

A 3:2 LANDSCAPE transparent PNG sprite sheet for a gorgeous educational baby game, SIX INDIVIDUAL CUTOUT OBJECTS in a strict invisible grid of 3 equal columns x 2 equal rows. All six are separate, each is centered in its square cell with generous clear margins, evenly spaced at x=16.7%,50%,83.3% and y=25%,75%. Absolutely NO overlapping. No grid lines, backgrounds, badges, text, stickers or frames. Transparent background. Each icon is an original high-end stylized 3D children's toy illustration, carefully sculpted soft matte polymer clay with a subtly tactile satin surface, big round volumes, joyful vibrant natural colors, milky highlights from upper left, adorable front-facing expressions, little glossy dark brown oval eyes with glints, tiny happy smiling mouths, blush pink cheeks. Exceptionally readable for a 1 year old. No arms or legs on fruit or veggies. Consistent extremely polished studio-quality 3D asset renders, no outlines. No ground plane, no shadows outside the silhouette. Show all objects completely, no crops, no extra items. TOP row left to right: one plump bright RED APPLE with a short brown stem and one green leaf, a small curved bunch of ripe yellow BANANAS, a cute bunch of rich purple GRAPES with one green leaf. BOTTOM row left to right: one scarlet STRAWBERRY with yellow seed dimples and green crown, one triangular red WATERMELON SLICE with black seeds and striped green rind, one plump vivid orange TANGERINE with a single green leaf. Only one face per icon including the bunches. Each fruit in a lively slightly angled pose, facing us.

### veg

A 3:2 LANDSCAPE transparent PNG sprite sheet for a gorgeous educational baby game, SIX INDIVIDUAL CUTOUT OBJECTS in a strict invisible grid of 3 equal columns x 2 equal rows. All six are separate, each is centered in its square cell with generous clear margins, evenly spaced at x=16.7%,50%,83.3% and y=25%,75%. Absolutely NO overlapping. No grid lines, backgrounds, badges, text, stickers or frames. Transparent background. Each icon is an original high-end stylized 3D children's toy illustration, carefully sculpted soft matte polymer clay with a subtly tactile satin surface, big round volumes, joyful vibrant natural colors, milky highlights from upper left, adorable front-facing expressions, little glossy dark brown oval eyes with glints, tiny happy smiling mouths, blush pink cheeks. Exceptionally readable for a 1 year old. No arms or legs on fruit or veggies. Consistent extremely polished studio-quality 3D asset renders, no outlines. No ground plane, no shadows outside the silhouette. Show all objects completely, no crops, no extra items. TOP row left to right: one plump orange CARROT tilted diagonally with a leafy green top, one vivid green fluffy broccoli floret with thick pale green stem, a fat yellow sweet CORN COB with green husk opened at sides. BOTTOM row left to right: one bright red round TOMATO with a star-shaped green calyx, a shiny curved purple EGGPLANT tilted diagonally with green cap, a round ribbed orange PUMPKIN with short curled stem. One cute face on each.

### animal

A 3:2 LANDSCAPE transparent PNG sprite sheet for a gorgeous educational baby game, SIX INDIVIDUAL CUTOUT OBJECTS in a strict invisible grid of 3 equal columns x 2 equal rows. All six are separate, each is centered in its square cell with generous clear margins, evenly spaced at x=16.7%,50%,83.3% and y=25%,75%. Absolutely NO overlapping. No grid lines, backgrounds, badges, text, stickers or frames. Transparent background. Each icon is an original high-end stylized 3D children's toy illustration, carefully sculpted soft matte polymer clay with a subtly tactile satin surface, big round volumes, joyful vibrant natural colors, milky highlights from upper left, adorable front-facing expressions, little glossy dark brown oval eyes with glints, tiny happy smiling mouths, blush pink cheeks. Exceptionally readable for a 1 year old. No arms or legs on fruit or veggies. Consistent extremely polished studio-quality 3D asset renders, no outlines. No ground plane, no shadows outside the silhouette. Show all objects completely, no crops, no extra items. TOP row left to right: seated orange tabby KITTEN with a white tummy and cute pointy ears, seated tan and cream PUPPY with floppy ears and sticking out a little pink tongue, white baby DUCK with big orange bill and orange webbed feet. BOTTOM row left to right: cute sitting black and white spotted DAIRY COW with a pink nose and tiny horns, sitting white fluffy curly woolly LAMB with floppy ears, round fluffy lemon yellow baby CHICK with tiny orange beak and feet, small tuft of feathers. Give each a big head and tiny full body, facing camera in slight three quarter view. Distinct and anatomically recognizable, extremely lovable, simple. No clothing or props.

### fruitOpen

Create the SECOND animation frame sheet to go with this exact transparent sprite sheet. Preserve the same six subjects in the same order, the same adorable 3D clay toy style with vibrant colors, lighting and proportions as the provided image. 1536x1024 LANDSCAPE transparent PNG. STRICTLY three equal columns and two equal rows. Each object group MUST be entirely contained in its own 512x512 square with clear empty margins on ALL sides, leave at least 32 px around each group. Do not crop, no drop shadows, no letters or background. Now show the INSIDE of each respective fruit or vegetable after it's cut open. Each as a large adorable half with its cut face tilted toward the viewer, with one smaller slice leaning against it at lower right, no whole ones. Cut surfaces realistic in color and anatomically informative, simplified for toddlers. Keep the little happy eyes and smile on one side, but make sure inside flesh remains very clear and recognizable. No knives or plates. Top left halved red apple with ivory cream flesh, central brown seeds and leaf, top middle yellow banana partially peeled showing cream flesh and two round slices, top right several purple grapes cut open showing pale translucent greenish juicy centers. Bottom left strawberry halved lengthwise showing red and white center with leafy crown, bottom middle half watermelon showing pink-red juicy flesh and black seeds, green striped rind and triangular wedge, bottom right peeled tangerine with vivid orange juicy segments inside and one segment apart.

### vegOpen

Create the SECOND animation frame sheet to go with this exact transparent sprite sheet. Preserve the same six subjects in the same order, the same adorable 3D clay toy style with vibrant colors, lighting and proportions as the provided image. 1536x1024 LANDSCAPE transparent PNG. STRICTLY three equal columns and two equal rows. Each object group MUST be entirely contained in its own 512x512 square with clear empty margins on ALL sides, leave at least 32 px around each group. Do not crop, no drop shadows, no letters or background. Now show the INSIDE of each respective fruit or vegetable after it's cut open. Each as a large adorable half with its cut face tilted toward the viewer, with one smaller slice leaning against it at lower right, no whole ones. Cut surfaces realistic in color and anatomically informative, simplified for toddlers. Keep the little happy eyes and smile on one side, but make sure inside flesh remains very clear and recognizable. No knives or plates. Top left orange carrot with leafy top cut into thick orange coins, top middle broccoli cut in half lengthwise showing branching pale green stalk and green buds, top right yellow corn cut across into thick rounds with creamy white cob visible surrounded by golden kernels. Bottom left ripe tomato halved showing red seed chambers and pale ribs, bottom middle purple eggplant halved lengthwise showing off-white interior flesh and tiny ivory seeds surrounded with thin purple skin, bottom right pumpkin cut open revealing orange flesh and pale seeds in center cavity.

### animalMove

Create the SECOND animation frame sheet to go with this exact transparent sprite sheet. Preserve the same six subjects in the same order, the same adorable 3D clay toy style with vibrant colors, lighting and proportions as the provided image. 1536x1024 LANDSCAPE transparent PNG. STRICTLY three equal columns and two equal rows. Each object group MUST be entirely contained in its own 512x512 square with clear empty margins on ALL sides, leave at least 32 px around each group. Do not crop, no drop shadows, no letters or background. Now all six baby animals same design, each with a different excited pose as if responding to a friendly tap. Top left the orange kitten has both eyes squeezed shut in happy crescent shapes and is waving one paw with pink pads. Top middle puppy has perked ears and is lifting both paws playfully, tail up, open happy barking mouth. Top right white duck with raised wings is standing flapping its wings, open orange beak. Bottom left black and white dairy cow faces us and lifts its head to moo with closed happy eyes. Bottom middle white fluffy lamb has its front feet up mid-jump, ears flying, eyes closed and mouth happily open. Bottom right yellow chick spreads its wings wide, looking up, open beak and eyes happy crescents.

### melon

One single isolated large WHOLE UNCUT bright green striped round watermelon as a cute baby game icon, dark green wavy stripes on pale green, a little curly vine on top. Adorable glossy eyes, smile and pink cheeks on the green rind. Match the original cute clay illustration style of this reference perfectly. A single fruit only, fully intact exterior, no pink fruit flesh, no slices, no other fruit or characters, filling the frame. Square with transparent background.

### garden

Wide landscape format, a full bleed 16:9 BACKGROUND ONLY for an adorable preschool mobile game. Simple beautiful 3D illustration in a handmade soft satin clay world, sunlit pastel sky blue gradient to pale warm cream near horizon. Big feeling of airy open space. Camera front-on. The sky occupies the upper 75% of the canvas. Just a few puffy rounded soft ivory clouds at extreme left and extreme right of the sky, and a tiny buttery yellow sun peeking behind a cloud at far upper left. Pale distant teal hills, soft spring green grassy rolling pasture across the bottom quarter of image. Tufts of soft rounded grass, clusters of chunky daisy flowers in white and yellow, little pink flowers, clover and tiny colorful wildflowers concentrated at the bottom corners. One small round topiary at very far right, a short rustic picket fence partly hidden in grass on far left. Very calm simple sunny inviting cheerful peaceful place with toy-like sculpted shapes. Gorgeous studio lighting, diffused ambient occlusion. Middle 75% of image should be uninterrupted clear soft sky and a little grass, will be covered with buttons. No creatures, text, props in the middle, no buttons, frames or grid.

### learn

Create a bright cheerful full bleed landscape 4:3 game cover illustration for a talking picture book app for babies. A cute orange tabby kitten peeking over an open cream-colored thick book with rounded corners which has popped open on a sunny mint green meadow. A big shiny red apple with one green leaf on the left and orange carrot with green leaves on right emerge out of the book, all three have cute smiling faces, little glossy dark oval eyes with glints and rosy cheeks, mouth open in joy, waving paw. Golden star sparkles flying around them. Clear saturated sky blue background with little soft clouds. Beautiful tactile premium 3D polymer clay toy render, vibrant luminous colors, milk soft highlights, joyful iconic composition. Tight group in center with all three unobstructed faces visible, large simple shapes, edge to edge artwork. No words, no letters or glyphs, no logos.

## 扩展图鉴提示词

每组使用下方对应的通用段，紧接四行内容。插画和实物风格共用相同顺序。

### 插画果蔬

Generate a transparent landscape 1536x1024 game sprite sheet of EXACTLY 24 separate icons arranged as a perfectly regular grid SIX COLUMNS by FOUR ROWS with no grid lines. Each icon centered within its 256x256 square, with a generous 15% empty margin around it and no contact with neighbors. Keep each row the same height, and exactly 6 equal width columns on each row. These are gorgeous cute professional 3D clay toy illustrations, perfectly recognizable for toddlers, bright natural colors, tactile matte surfaces, soft light from upper left, big round volumes, tiny rosy cheeks, cute dark glossy button eyes and sweet little smiles. Consistent size, clean well isolated simple 3D icons with TRANSPARENT background and NO borders, outlines, shadows, lettering, text or grid. Show each whole icon within its cell. 12 different fruits or vegetables in two corresponding states each. Row 1 and row 3 show the WHOLE uncut item with sweet smiling facial features, no limbs. Directly below each whole item, in row 2 or row 4 respectively, show the same food CUT OPEN with a clear view of the INSIDE cross-section of a cut half facing us with a smaller slice beside it. Show correct inside colors, seeds, flesh and rind or cut leaves and stalks, no face needed on the inside. No knives. Follow this layout exactly, left to right:

### 实物果蔬

Generate a transparent landscape 1536x1024 CATALOG PHOTO CONTACT SHEET of EXACTLY 24 separate photorealistic cutout photographs arranged as a perfectly regular grid SIX COLUMNS by FOUR ROWS with no grid lines. Each icon centered within its 256x256 square, with a generous 15% empty margin around it and no contact with neighbors. Keep each row the same height, and exactly 6 equal width columns on each row. These must be REAL LIFE DSLR PHOTOGRAPHS for a Chinese visual dictionary: absolutely natural, physically accurate materials and textures, full natural detail, vivid lifelike colors, authentic shapes and true anatomy, in consistent professional soft studio photography lighting. Absolutely NO cartoon, illustrations, CGI, toys, clay, anthropomorphism, drawn faces, eyes or smiles on the food. TRANSPARENT background, no frames, text, grid lines, numbers, labels or drop shadows. Each photograph isolated and fully contained in its square, with consistent size. 12 different fruits or vegetables in two corresponding states each. Row 1 and row 3 show the WHOLE uncut item with natural texture and color, ABSOLUTELY NO FACES, no limbs. Directly below each whole item, in row 2 or row 4 respectively, show the same food CUT OPEN with a clear view of the INSIDE cross-section of a cut half facing us with a smaller slice beside it. Show correct inside colors, seeds, flesh and rind or cut leaves and stalks, no face needed on the inside. No knives. Follow this layout exactly, left to right:

### 插画动物

Generate a transparent landscape 1536x1024 game sprite sheet of EXACTLY 24 separate icons arranged as a perfectly regular grid SIX COLUMNS by FOUR ROWS with no grid lines. Each icon centered within its 256x256 square, with a generous 15% empty margin around it and no contact with neighbors. Keep each row the same height, and exactly 6 equal width columns on each row. These are gorgeous cute professional 3D clay toy illustrations, perfectly recognizable for toddlers, bright natural colors, tactile matte surfaces, soft light from upper left, big round volumes, tiny rosy cheeks, cute dark glossy button eyes and sweet little smiles. Consistent size, clean well isolated simple 3D icons with TRANSPARENT background and NO borders, outlines, shadows, lettering, text or grid. Show each whole icon within its cell. 24 different adorable baby animals, big heads, small full bodies in playful poses, all facing us. Follow this layout exactly, left to right:

### 实物动物

Generate a transparent landscape 1536x1024 CATALOG PHOTO CONTACT SHEET of EXACTLY 24 separate photorealistic cutout photographs arranged as a perfectly regular grid SIX COLUMNS by FOUR ROWS with no grid lines. Each icon centered within its 256x256 square, with a generous 15% empty margin around it and no contact with neighbors. Keep each row the same height, and exactly 6 equal width columns on each row. These must be REAL LIFE DSLR PHOTOGRAPHS for a Chinese visual dictionary: absolutely natural, physically accurate materials and textures, full natural detail, vivid lifelike colors, authentic shapes and true anatomy, in consistent professional soft studio photography lighting. Absolutely NO cartoon, illustrations, CGI, toys, clay, anthropomorphism, drawn faces, eyes or smiles on the food. TRANSPARENT background, no frames, text, grid lines, numbers, labels or drop shadows. Each photograph isolated and fully contained in its square, with consistent size. Real animals. Photorealistic, sharp detailed feathers and fur, true natural markings. Show FULL BODY including feet and head, three-quarter view of each real animal, each alone. Follow this layout exactly, left to right:

### 水果组 1

```
Row 1 WHOLE uncut: yellow Asian pear with stem | pink peach with pit | two red cherries with stems | fuzzy brown kiwi green inside | golden pineapple with green crown | golden mango
Row 2 cut open halves: yellow Asian pear with stem | pink peach with pit | two red cherries with stems | fuzzy brown kiwi green inside | golden pineapple with green crown | golden mango
Row 3 WHOLE uncut: yellow lemon | blueberries | pink dragon fruit white pulp black seeds | orange with green leaf | pink grapefruit | netted cantaloupe orange flesh
Row 4 cut open halves: yellow lemon | blueberries | pink dragon fruit white pulp black seeds | orange with green leaf | pink grapefruit | netted cantaloupe orange flesh
```

### 水果组 2

```
Row 1 WHOLE uncut: red bumpy lychee white pulp | brown longan white flesh black seed | red pomegranate full of ruby seeds | brown hairy coconut white flesh | dark green avocado | green durian spiky yellow pulp
Row 2 cut open halves: red bumpy lychee white pulp | brown longan white flesh black seed | red pomegranate full of ruby seeds | brown hairy coconut white flesh | dark green avocado | green durian spiky yellow pulp
Row 3 WHOLE uncut: purple plum | orange apricot | orange persimmon | purple mangosteen white segments | yellow starfruit star slice | green papaya orange flesh black seeds
Row 4 cut open halves: purple plum | orange apricot | orange persimmon | purple mangosteen white segments | yellow starfruit star slice | green papaya orange flesh black seeds
```

### 水果组 3

```
Row 1 WHOLE uncut: purple fig | yellow passion fruit with seeded pulp | red rambutan with soft bristles | green guava pink center | red raspberries | dark blackberries
Row 2 cut open halves: purple fig | yellow passion fruit with seeded pulp | red rambutan with soft bristles | green guava pink center | red raspberries | dark blackberries
Row 3 WHOLE uncut: green honeydew melon | golden pomelo with pink flesh thick rind | tiny orange kumquat | green lime | yellow loquat | dark purple mulberry
Row 4 cut open halves: green honeydew melon | golden pomelo with pink flesh thick rind | tiny orange kumquat | green lime | yellow loquat | dark purple mulberry
```

### 水果组 4

```
Row 1 WHOLE uncut: red jujube | red Chinese hawthorn | red wax apple bell shaped | dark red bumpy yangmei bayberry | brown scaly snakefruit white inside | green knobby sugar apple
Row 2 cut open halves: red jujube | red Chinese hawthorn | red wax apple bell shaped | dark red bumpy yangmei bayberry | brown scaly snakefruit white inside | green knobby sugar apple
Row 3 WHOLE uncut: green jackfruit yellow bulbs | orange persian melon | yellow canary melon | green grapes | red prickly pear fruit | yellow peach
Row 4 cut open halves: green jackfruit yellow bulbs | orange persian melon | yellow canary melon | green grapes | red prickly pear fruit | yellow peach
```

### 蔬菜组 1

```
Row 1 WHOLE uncut: brown potato | dark green cucumber | long white daikon radish | round green cabbage | long napa cabbage | purple onion
Row 2 cut open halves: brown potato | dark green cucumber | long white daikon radish | round green cabbage | long napa cabbage | purple onion
Row 3 WHOLE uncut: green bell pepper | red bell pepper | yellow bell pepper | long red chili pepper | white cauliflower | purple cabbage
Row 4 cut open halves: green bell pepper | red bell pepper | yellow bell pepper | long red chili pepper | white cauliflower | purple cabbage
```

### 蔬菜组 2

```
Row 1 WHOLE uncut: red sweet potato golden flesh | brown hairy taro root white flesh | purple sweet potato purple flesh | lotus root with holes | brown long chinese yam white inside | pink round radish white flesh
Row 2 cut open halves: red sweet potato golden flesh | brown hairy taro root white flesh | purple sweet potato purple flesh | lotus root with holes | brown long chinese yam white inside | pink round radish white flesh
Row 3 WHOLE uncut: green zucchini | bitter melon bumpy green | light green bottle gourd | long ridged luffa gourd | dark green winter melon white flesh | green chayote
Row 4 cut open halves: green zucchini | bitter melon bumpy green | light green bottle gourd | long ridged luffa gourd | dark green winter melon white flesh | green chayote
```

### 蔬菜组 3

```
Row 1 WHOLE uncut: green peas in a pod | green edamame pod | green beans | flat snow pea pod | green okra with star cut | broad bean pod
Row 2 cut open halves: green peas in a pod | green edamame pod | green beans | flat snow pea pod | green okra with star cut | broad bean pod
Row 3 WHOLE uncut: shiitake mushroom brown | white button mushroom | enoki mushrooms bunch | king oyster mushroom | brown oyster mushrooms | black wood ear fungus
Row 4 cut open halves: shiitake mushroom brown | white button mushroom | enoki mushrooms bunch | king oyster mushroom | brown oyster mushrooms | black wood ear fungus
```

### 蔬菜组 4

```
Row 1 WHOLE uncut: green bok choy | green leaf lettuce | spinach bunch | green celery stalks | green asparagus | bamboo shoot
Row 2 cut open halves: green bok choy | green leaf lettuce | spinach bunch | green celery stalks | green asparagus | bamboo shoot
Row 3 WHOLE uncut: white garlic bulb | yellow ginger | green scallion | brown burdock root | dark red beetroot | pale fennel bulb green fronds
Row 4 cut open halves: white garlic bulb | yellow ginger | green scallion | brown burdock root | dark red beetroot | pale fennel bulb green fronds
```

### 动物组 1

```
Row 1: white rabbit | brown pony | pink pig | white goose | rooster | donkey
Row 2: hamster | squirrel | hedgehog | green parrot | pigeon | white mouse
Row 3: lion | tiger | giant panda | brown bear | monkey | fox
Row 4: elephant | giraffe | zebra | hippo | rhino | camel
```

### 动物组 2

```
Row 1: kangaroo | koala | sloth | spotted deer | leopard | gorilla
Row 2: wolf | polar bear | raccoon | red panda | otter | seal
Row 3: dolphin | blue whale | shark | orange clownfish | goldfish | seahorse
Row 4: crab | red lobster | pink octopus | jellyfish | sea turtle | starfish
```

### 动物组 3

```
Row 1: penguin | owl | peacock | pink flamingo | white swan | black and white magpie
Row 2: eagle | sparrow | woodpecker | swallow | ostrich | toucan
Row 3: frog | green snake | green crocodile | chameleon | snail | ladybug
Row 4: bee | butterfly | dragonfly | ant | caterpillar | spider
```

### 实物果蔬首页

```
Row 1 WHOLE uncut: whole red apple with a leaf | bunch of yellow bananas | bunch of purple grapes | strawberry | whole green striped watermelon | mandarin orange
Row 2 cut open halves: whole red apple with a leaf | bunch of yellow bananas | bunch of purple grapes | strawberry | whole green striped watermelon | mandarin orange
Row 3 WHOLE uncut: orange carrot | broccoli | corn cob with husk | red tomato | purple eggplant | orange pumpkin
Row 4 cut open halves: orange carrot | broccoli | corn cob with husk | red tomato | purple eggplant | orange pumpkin
```

### 实物动物首页

```
Row 1: orange tabby kitten | golden retriever puppy | white duck | black and white dairy cow | white sheep | yellow baby chick
Row 2: orange tabby kitten lifting its paw | golden retriever puppy jumping | white duck flapping wings | black and white dairy cow grazing | white sheep walking | yellow baby chick pecking
Row 3: white rabbit | brown pony | pink pig | white goose | rooster | donkey
Row 4: lion | tiger | giant panda | brown bear | monkey | fox
```
