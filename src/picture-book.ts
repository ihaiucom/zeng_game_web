export type Picture = {
  name: string
  fact: string
  movie?: string
  sound?: string
  motion?: 'hop' | 'sway' | 'fly' | 'swim'
}

export type Category = 'fruit' | 'veg' | 'animal'
export const categories: Record<Category, string> = { fruit: '水果', veg: '蔬菜', animal: '动物' }
export const pageSize = 6

// Use the same fact for the subtitle and the spoken description. Override it
// only when the footage shows a different activity from the illustration.
export const realMovieFacts: Partial<Record<string, string>> = {
  rabbit: '小兔竖着长耳朵，小嘴一动一动地吃草。',
  horse: '小马低下头，在草地上慢慢吃草。',
  goose: '大鹅伸长脖子，张开嘴巴，嘎嘎叫。',
  squirrel: '松鼠用两只前爪抱着苹果，一口一口地啃。',
  mouse: '小老鼠动动长胡子，在草丛里找吃的。',
  bear: '棕熊低着头，一边走，一边用鼻子闻。',
  monkey: '猴子的小手很灵巧，拿着玉米慢慢吃。',
  elephant: '大象把长鼻子伸进水里，吸了水，再卷起来。',
  kangaroo: '袋鼠的尾巴又粗又长，能帮它保持平衡。',
  leopard: '花豹身上有一朵朵花斑，走进草丛就很难看见了。',
  gorilla: '大猩猩用手抓住树枝，慢慢地嚼。',
  polar: '北极熊披着厚厚的白毛，趴在石头上休息。',
  dolphin: '海豚和伙伴们一起游，身后留下一串串白色的水花。',
  shark: '鲨鱼左右摆动尾巴，贴着海底往前游。',
  owl: '猫头鹰睁着圆圆的大眼睛，转过头来看一看。',
  magpie: '喜鹊穿着黑白衣，拖着长尾巴，在草地上找吃的。',
  eagle: '老鹰站在高高的树枝上，转着头往远处看。',
  frog: '小青蛙一叫，喉咙下面就鼓起一个小气球。',
  chameleon: '变色龙转动眼睛，两只眼睛能看向不同的地方。',
  ant: '小蚂蚁举着黄色的花瓣，一只跟着一只往前走。',
}

// Each group of six matches a page of the art, in reading order.
function food(name: string, fact: string): Picture {
  return { name, fact }
}
function animal(
  name: string,
  fact: string,
  movie: string,
  sound: string,
  motion: Picture['motion'] = 'hop',
): Picture {
  return { name, fact, movie, sound, motion }
}

export const pictures: Record<Category, Picture[]> = {
  fruit: [
    food('苹果', '苹果有红的，也有绿的。陕西的果园里，苹果脆甜多汁。'),
    food('香蕉', '香蕉黄黄的，弯弯的，像月亮。'),
    food('葡萄', '紫葡萄，一串串，挂在藤上。'),
    food('草莓', '草莓红红的，身上有好多小点点。'),
    food('西瓜', '西瓜穿着绿衣裳，里面是红红的。'),
    food('橘子', '剥开橘子皮，里面一瓣一瓣的。'),

    food('梨', '梨的肚子圆鼓鼓，果肉脆脆的，水分多。'),
    food('桃子', '桃子粉嘟嘟，皮上有一层细细的绒毛。'),
    food('樱桃', '小樱桃，红又亮，头上有根细细的柄。'),
    food('猕猴桃', '褐色的毛毛衣里，藏着一圈小黑籽。'),
    food('菠萝', '菠萝头顶一丛绿叶，果肉金黄金黄的。'),
    food('芒果', '芒果香香甜甜的，海南有很多芒果树。'),

    food('柠檬', '黄柠檬，闻起来香，尝起来酸。'),
    food('蓝莓', '小小的蓝莓，穿着蓝紫色的外衣。'),
    food('火龙果', '火龙果像一团小火苗，果肉里有好多小黑籽。'),
    food('橙子', '圆圆的橙子，能榨出酸甜的橙汁。'),
    food('西柚', '切开西柚，看看粉红色的果肉。'),
    food('哈密瓜', '新疆的哈密瓜香甜多汁，瓜皮上有细细的网纹。'),

    food('荔枝', '荔枝的外壳有小疙瘩，里面的果肉白白的。'),
    food('龙眼', '龙眼圆溜溜，剥开像一只大眼睛。'),
    food('石榴', '打开石榴，里面挤满了红宝石一样的果粒。'),
    food('椰子', '椰子长在高高的树上，果壳里有椰子水。'),
    food('牛油果', '牛油果有个大大的核，果肉像奶油一样软。'),
    food('榴莲', '榴莲的外壳有尖刺，里面的果肉软软的。'),

    food('李子', '紫李子，圆滚滚，酸酸甜甜的。'),
    food('杏子', '黄澄澄的杏子，中间有一颗硬硬的核。'),
    food('柿子', '柿子熟了，像一个个小灯笼挂在树上。'),
    food('山竹', '山竹有厚厚的紫色外壳，里面有白白的果瓣。'),
    food('杨桃', '杨桃横着切开，像一颗五角星。'),
    food('木瓜', '木瓜的果肉是橙色的，中间藏着许多黑籽。'),

    food('无花果', '无花果的小花，悄悄藏在里面。'),
    food('百香果', '百香果闻起来很香，里面有酸甜的果汁。'),
    food('红毛丹', '红毛丹，红彤彤，长着一身弯弯的软毛。'),
    food('番石榴', '番石榴也叫芭乐，有的果肉是粉色的。'),
    food('树莓', '红树莓，好多小果粒挤在一起。'),
    food('黑莓', '成熟的黑莓，紫黑发亮，像一颗颗小珠子。'),

    food('蜜瓜', '蜜瓜甜甜的，切开有淡绿色的果肉。'),
    food('柚子', '大柚子有厚厚的皮，一瓣就有好大一块。'),
    food('金桔', '金桔小小的，金灿灿的，像个小太阳。'),
    food('青柠', '青柠绿油油，果汁酸溜溜。'),
    food('枇杷', '枇杷一簇簇，金黄金黄的，里面有亮亮的核。'),
    food('桑葚', '桑葚长在桑树上，熟了会变成紫黑色。'),

    food('红枣', '红枣两头圆，里面有一颗长长的核。'),
    food('山楂', '红红的山楂有小白点，吃起来酸溜溜。'),
    food('莲雾', '莲雾像个小铃铛，果肉清脆多汁。'),
    food('杨梅', '杨梅浑身都是小突起，味道酸酸甜甜。'),
    food('蛇皮果', '蛇皮果的外皮，像一片片褐色的鳞片。'),
    food('番荔枝', '番荔枝穿着绿外套，鼓起一个个小包。'),

    food('菠萝蜜', '菠萝蜜长得很大，里面藏着金黄的果包。'),
    food('橙肉甜瓜', '甜瓜切开，橙色的果肉包着一窝瓜籽。'),
    food('黄皮甜瓜', '黄皮甜瓜，外皮黄，果肉颜色浅。'),
    food('青提', '青提是绿色的葡萄，一颗颗晶莹透亮。'),
    food('仙人掌果', '仙人掌也会结果，果皮上长着细细的小刺。'),
    food('黄桃', '黄桃的皮黄，果肉也是黄黄的。'),
  ],
  veg: [
    food('胡萝卜', '胡萝卜是橙色的，藏在泥土里。'),
    food('西兰花', '西兰花绿绿的，像一棵小树。'),
    food('玉米', '玉米粒，黄灿灿，排得真整齐。'),
    food('西红柿', '西红柿圆圆的，吃起来酸酸甜甜。'),
    food('茄子', '紫色的茄子，戴着一顶小绿帽。'),
    food('南瓜', '大南瓜，肚子圆，里面有好多南瓜籽。'),

    food('土豆', '土豆也叫马铃薯，长在泥土里。'),
    food('黄瓜', '黄瓜细细长长，绿色的皮，清脆的瓤。'),
    food('白萝卜', '白萝卜上面长绿叶，白白的根藏在地下。'),
    food('卷心菜', '卷心菜一层包一层，抱成了一个大圆球。'),
    food('大白菜', '大白菜有白白的菜帮，叶子皱巴巴。'),
    food('洋葱', '切开洋葱，一圈套一圈。'),

    food('青椒', '青椒绿油油，肚子里面空空的。'),
    food('红甜椒', '红甜椒颜色鲜艳，吃起来脆脆甜甜的。'),
    food('黄甜椒', '黄甜椒像小灯笼，里面有白色的小籽。'),
    food('辣椒', '红辣椒，尖尖的，尝起来辣辣的。'),
    food('菜花', '白白的菜花，像一朵蓬松的云。'),
    food('紫甘蓝', '紫甘蓝的叶子，一片挨着一片卷起来。'),

    food('红薯', '红薯埋在土里，烤熟了香喷喷。'),
    food('芋头', '芋头穿着毛毛衣，里面的肉是浅色的。'),
    food('紫薯', '切开紫薯，里面也是紫色的。'),
    food('莲藕', '莲藕长在池塘的泥里，切开有好多小洞。'),
    food('山药', '山药长长的，剥开褐色的皮，里面白白的。'),
    food('樱桃萝卜', '小萝卜，圆又圆，红红的皮，白白的心。'),

    food('西葫芦', '西葫芦外皮绿，切成圆片像小轮子。'),
    food('苦瓜', '苦瓜的皮凹凸不平，味道有点苦。'),
    food('葫芦', '葫芦挂在藤上，肚子大，腰儿细。'),
    food('丝瓜', '丝瓜爬上架，开出黄色的小花。'),
    food('冬瓜', '冬瓜个头大，绿皮里包着白白的瓜肉。'),
    food('佛手瓜', '佛手瓜像两只合在一起的小手。'),

    food('豌豆', '打开豆荚，小豌豆排排坐。'),
    food('毛豆', '毛豆的豆荚上，有一层细细的绒毛。'),
    food('四季豆', '四季豆长长的，豆荚里躲着小豆子。'),
    food('荷兰豆', '荷兰豆的豆荚扁扁的，像绿色的小船。'),
    food('秋葵', '秋葵切开像星星，星星里面有小白籽。'),
    food('蚕豆', '蚕豆的豆荚胖乎乎，里面住着大豆子。'),

    food('香菇', '香菇撑着褐色的小伞，闻起来香香的。'),
    food('口蘑', '白白的小口蘑，戴着圆圆的帽子。'),
    food('金针菇', '金针菇细细长长，挤在一起长。'),
    food('杏鲍菇', '杏鲍菇的柄粗粗的，帽子小小的。'),
    food('平菇', '平菇的帽子展开来，像一把把小扇子。'),
    food('木耳', '木耳长在木头上，像一只小耳朵。'),

    food('小白菜', '小白菜的叶子绿油油，菜柄胖乎乎。'),
    food('生菜', '生菜叶子的边，卷起一圈小波浪。'),
    food('菠菜', '菠菜的叶子绿绿的，菜根常常是粉红色。'),
    food('芹菜', '芹菜的柄长长的，闻起来有特别的香味。'),
    food('芦笋', '芦笋从土里钻出来，顶着尖尖的小脑袋。'),
    food('竹笋', '竹笋是竹子的小宝宝，穿着一层层笋衣。'),

    food('大蒜', '打开一个蒜头，里面有好几瓣蒜。'),
    food('生姜', '生姜长得弯弯曲曲，闻起来有点辣。'),
    food('小葱', '小葱下面白，上面绿，葱叶里面空空的。'),
    food('牛蒡', '牛蒡的根又细又长，藏在泥土里。'),
    food('甜菜根', '甜菜根红得发紫，切开有一圈圈花纹。'),
    food('球茎茴香', '茴香的叶子细细的，像轻轻的羽毛。'),
  ],
  animal: [
    animal('小猫', '小猫有长长的胡子，喜欢舔爪子。', 'cat', 'cat', 'sway'),
    animal('小狗', '小狗的鼻子很灵，开心时会摇尾巴。', 'dog', 'dog'),
    animal('小鸭', '小鸭的嘴巴扁扁的，喜欢在水里游。', 'duck', 'duck', 'swim'),
    animal('奶牛', '奶牛身上有黑白花纹，爱吃青草。', 'cow', 'cow', 'sway'),
    animal('小羊', '小羊的毛软绵绵，喜欢和羊群一起走。', 'sheep', 'sheep'),
    animal('小鸡', '小鸡毛茸茸的，喜欢低头啄米。', 'chick', 'chick'),

    animal('小兔', '小兔耳朵长，后腿一蹬，跳得远。', 'rabbit', 'hop'),
    animal('小马', '小马抖抖鬃毛，在草地上奔跑。', 'horse', 'horse'),
    animal('小猪', '小猪的鼻子圆圆的，会拱开泥土找食物。', 'pig', 'pig', 'sway'),
    animal('大鹅', '大鹅脖子长，脚趾之间有蹼，划水很快。', 'goose', 'goose', 'swim'),
    animal('公鸡', '公鸡头上有红鸡冠，天亮了会打鸣。', 'rooster', 'rooster', 'sway'),
    animal('毛驴', '毛驴的耳朵长，走起路来哒哒哒。', 'donkey', 'hooves'),

    animal('仓鼠', '仓鼠把食物装进脸颊两边的小口袋里。', 'hamster', 'nibble'),
    animal('松鼠', '松鼠甩着大尾巴，在树枝间跳来跳去。', 'squirrel', 'nibble'),
    animal('刺猬', '刺猬背上有尖刺，害怕时会缩成一团。', 'hedgehog', 'leaves', 'sway'),
    animal('鹦鹉', '鹦鹉有弯弯的嘴，有些会学人说话。', 'parrot', 'parrot', 'fly'),
    animal('鸽子', '鸽子咕咕叫，走路时脑袋一点一点。', 'pigeon', 'dove', 'fly'),
    animal('老鼠', '小老鼠的胡子动一动，夜里出来找吃的。', 'mouse', 'mouse'),

    animal('狮子', '雄狮脖子上有长长的鬃毛，吼声传得很远。', 'lion', 'lion', 'sway'),
    animal('老虎', '老虎身上有条纹，走起路来静悄悄。', 'tiger', 'tiger'),
    animal('大熊猫', '大熊猫有黑眼圈，喜欢抱着竹子吃。', 'panda', 'nibble', 'sway'),
    animal('棕熊', '棕熊的爪子很有力，会挖土找食物。', 'bear', 'bear', 'sway'),
    animal('猴子', '猴子很灵活，抓着树枝荡来荡去。', 'monkey', 'monkey'),
    animal('狐狸', '狐狸有条蓬松的大尾巴，竖着耳朵听动静。', 'fox', 'leaves'),

    animal('大象', '大象甩甩长鼻子，吸起水来洗个澡。', 'elephant', 'elephant', 'sway'),
    animal('长颈鹿', '长颈鹿脖子长，能吃到高高的树叶。', 'giraffe', 'nibble', 'sway'),
    animal('斑马', '斑马身上的黑白条纹，每一匹都不一样。', 'zebra', 'hooves'),
    animal('河马', '河马的嘴巴大，白天常常泡在水里。', 'hippo', 'splash', 'swim'),
    animal('犀牛', '犀牛鼻子上长着角，脚步咚咚响。', 'rhino', 'steps', 'sway'),
    animal('骆驼', '骆驼背上有驼峰，能在沙漠里走很远。', 'camel', 'steps', 'sway'),

    animal('袋鼠', '袋鼠妈妈的肚子上，有个装宝宝的口袋。', 'kangaroo', 'hop'),
    animal('考拉', '考拉抱着树干睡觉，爱吃桉树叶。', 'koala', 'leaves', 'sway'),
    animal('树懒', '树懒倒挂在树枝上，慢悠悠地挪动。', 'sloth', 'leaves', 'sway'),
    animal('梅花鹿', '梅花鹿身上有白色小斑点，跑得很快。', 'deer', 'hooves'),
    animal('花豹', '花豹身上有花斑，爬树很拿手。', 'leopard', 'leaves'),
    animal('大猩猩', '大猩猩有长长的手臂，有时会拍拍胸膛。', 'gorilla', 'steps', 'sway'),

    animal('狼', '狼常常和伙伴一起生活，用长长的叫声联络。', 'wolf', 'wolf', 'sway'),
    animal('北极熊', '北极熊有厚厚的毛，会在冰冷的海水里游泳。', 'polar', 'splash', 'swim'),
    animal('浣熊', '浣熊眼睛周围黑黑的，前爪很灵巧。', 'raccoon', 'leaves'),
    animal('小熊猫', '小熊猫的尾巴有一圈圈花纹，爱爬树。', 'redpanda', 'leaves'),
    animal('水獭', '水獭游泳很快，喜欢在水里捉鱼。', 'otter', 'splash', 'swim'),
    animal('海豹', '海豹的脚像小桨，在水里游得快。', 'seal', 'seal', 'swim'),

    animal('海豚', '海豚常常结伴游泳，还会跃出水面。', 'dolphin', 'dolphin', 'swim'),
    animal('鲸鱼', '鲸鱼用肺呼吸，要游到水面上换气。', 'whale', 'whale', 'swim'),
    animal('鲨鱼', '鲨鱼的牙齿掉了，还会有新牙补上来。', 'shark', 'splash', 'swim'),
    animal('小丑鱼', '小丑鱼躲在海葵的触手里，游来游去。', 'clownfish', 'bubbles', 'swim'),
    animal('金鱼', '金鱼摆摆尾巴，轻轻地游过来。', 'goldfish', 'bubbles', 'swim'),
    animal('海马', '海马竖着游，尾巴会卷住海草。', 'seahorse', 'bubbles', 'swim'),

    animal('螃蟹', '螃蟹举着两只大钳子，横着走。', 'crab', 'bubbles', 'sway'),
    animal('龙虾', '龙虾有两根长触角，会在海底爬行。', 'lobster', 'bubbles', 'swim'),
    animal('章鱼', '章鱼有八条腕，腕上有很多小吸盘。', 'octopus', 'bubbles', 'swim'),
    animal('水母', '水母像一把小伞，一收一放向前游。', 'jellyfish', 'bubbles', 'swim'),
    animal('海龟', '海龟背着硬硬的壳，划着前肢在海里游。', 'turtle', 'splash', 'swim'),
    animal('海星', '海星像颗小星星，用好多小管足慢慢爬。', 'starfish', 'bubbles', 'sway'),

    animal('企鹅', '企鹅走路摇摇摆摆，在水里游得飞快。', 'penguin', 'penguin', 'sway'),
    animal('猫头鹰', '猫头鹰的眼睛大大的，很多猫头鹰夜里捉老鼠。', 'owl', 'owl', 'fly'),
    animal('孔雀', '雄孔雀展开漂亮的羽毛，像一把大扇子。', 'peacock', 'wings', 'sway'),
    animal('火烈鸟', '火烈鸟的腿细细长长，常常单脚站着。', 'flamingo', 'splash', 'sway'),
    animal('天鹅', '天鹅弯着长脖子，轻轻划过水面。', 'swan', 'swan', 'swim'),
    animal('喜鹊', '喜鹊有长尾巴，喜欢在高高的树上搭窝。', 'magpie', 'wings', 'fly'),

    animal('老鹰', '老鹰眼睛很亮，张开翅膀在高空盘旋。', 'eagle', 'eagle', 'fly'),
    animal('麻雀', '小麻雀在地上跳一跳，低头找谷粒。', 'sparrow', 'sparrow'),
    animal('啄木鸟', '啄木鸟的嘴像小锤子，笃笃笃，敲树干。', 'woodpecker', 'peck'),
    animal('燕子', '燕子尾巴像剪刀，在空中飞着捉虫。', 'swallow', 'wings', 'fly'),
    animal('鸵鸟', '鸵鸟不会飞，两条长腿跑得飞快。', 'ostrich', 'steps'),
    animal('巨嘴鸟', '巨嘴鸟的大嘴很轻，能摘到树上的果子。', 'toucan', 'wings', 'fly'),

    animal('青蛙', '青蛙后腿长，能跳远，也能游泳。', 'frog', 'frog'),
    animal('蛇', '蛇没有脚，弯着身子向前爬。', 'snake', 'snake', 'sway'),
    animal('鳄鱼', '鳄鱼眼睛长在头顶，藏在水里也能向外看。', 'crocodile', 'splash', 'swim'),
    animal('变色龙', '变色龙会变颜色，伸出长舌头捉虫子。', 'chameleon', 'leaves', 'sway'),
    animal('蜗牛', '蜗牛背着螺旋形的壳，慢慢往前爬。', 'snail', 'leaves', 'sway'),
    animal('瓢虫', '瓢虫背上有小点点，打开翅膀会飞。', 'ladybug', 'wings', 'fly'),

    animal('蜜蜂', '蜜蜂扇着翅膀，在花朵间采花蜜。', 'bee', 'wings', 'fly'),
    animal('蝴蝶', '蝴蝶的翅膀有漂亮的花纹，爱在花丛中飞舞。', 'butterfly', 'wings', 'fly'),
    animal('蜻蜓', '蜻蜓有两对翅膀，能停在空中。', 'dragonfly', 'wings', 'fly'),
    animal('蚂蚁', '小蚂蚁排着队，和伙伴一起搬食物。', 'ant', 'leaves'),
    animal('毛毛虫', '毛毛虫一口一口，啃着绿叶子。', 'caterpillar', 'nibble', 'sway'),
    animal('蜘蛛', '蜘蛛有八条腿，有的会织网捉小虫。', 'spider', 'leaves', 'sway'),
  ],
}
