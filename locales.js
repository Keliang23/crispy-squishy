// Columns use the same language order and saved preference as Blockbreak.
const gameLanguages=["zh-CN","en","zh-TW","ja","es","de","fr"];
const messages=new Map(`脆皮|Crispy|脆皮|パリッと|Crispy|Crispy|Crispy
捏捏| Squishy|捏捏|スクイーズ| Squishy| Squishy| Squishy
现场|Play|現場|遊ぶ|Jugar|Spielen|Jouer
工坊|Workshop|工坊|工房|Taller|Werkstatt|Atelier
成就|Awards|成就|実績|Logros|Erfolge|Succès
语言|Language|語言|言語|Idioma|Sprache|Langue
选择语言|Choose language|選擇語言|言語を選ぶ|Elegir idioma|Sprache wählen|Choisir la langue
返回|Back|返回|戻る|Volver|Zurück|Retour
{n} 级|Level {n}|{n} 級|レベル {n}|Nivel {n}|Stufe {n}|Niveau {n}
关闭声音|Mute sound|關閉聲音|音を消す|Silenciar|Ton aus|Couper le son
打开声音|Enable sound|打開聲音|音を出す|Activar sonido|Ton an|Activer le son
破壳经验|Shell-cracking experience|破殼經驗|殻割り経験値|Experiencia al romper la capa|Erfahrung fürs Knacken|Expérience de craquage
破壳进度|Shell cracking progress|破殼進度|殻割りの進み具合|Progreso de rotura|Fortschritt beim Knacken|Progression des fissures
试捏现场|Play area|試捏現場|プレイエリア|Zona de juego|Spielfläche|Zone de jeu
游戏导航|Game navigation|遊戲導覽|ゲームメニュー|Menú del juego|Spielmenü|Menu du jeu
随机生成一颗捏捏|Make a random squishy|隨機產生一顆捏捏|ランダムにスクイーズを作る|Crear un squishy al azar|Zufälliges Squishy erstellen|Créer un squishy au hasard
正在制作捏捏…|Making your squishy…|正在製作捏捏…|スクイーズを作っています…|Creando tu squishy…|Dein Squishy entsteht…|Création du squishy…
选择工坊模式|Workshop mode|選擇工坊模式|工房のモード|Modo de taller|Werkstattmodus|Mode de l’atelier
自由搭配|Custom recipe|自由搭配|自由に組み合わせる|Receta propia|Eigene Mischung|Recette sur mesure
现成配方|Ready-made recipes|現成配方|おすすめレシピ|Recetas preparadas|Fertige Rezepte|Recettes prêtes à jouer
造型|Shape|造型|形|Forma|Form|Forme
内芯|Core|內芯|中身|Relleno|Füllung|Cœur
脆壳|Shell|脆殼|殻|Capa crujiente|Hülle|Coque
外壳颜色|Shell color|外殼顏色|殻の色|Color de la capa|Hüllenfarbe|Couleur de la coque
内芯颜色|Core color|內芯顏色|中身の色|Color del relleno|Farbe der Füllung|Couleur du cœur
随机搭配|Shuffle|隨機搭配|おまかせ|Al azar|Auslosen|Au hasard
生成并试捏|Make & play|製作並試捏|作って遊ぶ|Crear y jugar|Erstellen & spielen|Créer et jouer
试捏配方|Recipes to try|試捏配方|遊べるレシピ|Recetas para probar|Rezepte zum Ausprobieren|Recettes à essayer
试捏 ›|Try ›|試捏 ›|遊ぶ ›|Probar ›|Spielen ›|Essayer ›
玩法|How to play|玩法|遊び方|Cómo jugar|Spielanleitung|Règles du jeu
怎么玩|How to play|怎麼玩|遊び方|Cómo jugar|Spielanleitung|Comment jouer
重新捏这颗|Reset this squishy|重新捏這顆|このスクイーズを元に戻す|Reiniciar este squishy|Dieses Squishy zurücksetzen|Restaurer ce squishy
重捏|Reset|重捏|元に戻す|Reiniciar|Neu starten|Rejouer
种子|Seed|種子|シード|Semilla|Seed|Graine
捏捏种子|Squishy seed|捏捏種子|スクイーズのシード|Semilla del squishy|Squishy-Seed|Graine du squishy
配方种子|Recipe seed|配方種子|レシピのシード|Semilla de la receta|Rezept-Seed|Graine de la recette
重建|Recreate|重建|再現する|Recrear|Nachbauen|Recréer
单指戳或揉，双指合拢挤压、分开拉伸，拖动空白处旋转；鼠标左键捏压、右键旋转；方向键转动、空格捏压|Poke or rub with one finger. Pinch to squeeze, spread to stretch. Drag empty space to rotate. Left-click to press, right-drag to rotate. Arrow keys rotate, Space squeezes.|單指戳或揉；雙指合攏擠壓、分開拉伸。拖曳空白處旋轉。滑鼠左鍵捏壓、右鍵拖曳旋轉；方向鍵轉動、空白鍵捏壓。|指一本で押したりこすったり。二本指を閉じて押し、開いて伸ばします。余白をドラッグして回転。左クリックで押し、右ドラッグで回転。矢印キーで回転、スペースで押します。|Toca o frota con un dedo. Junta dos dedos para apretar y sepáralos para estirar. Arrastra el fondo para girar. Clic izquierdo para apretar, arrastre derecho para girar. Flechas para girar y espacio para apretar.|Mit einem Finger drücken oder reiben. Zwei Finger zum Quetschen schließen, zum Dehnen spreizen. Am Hintergrund ziehen zum Drehen. Linksklick drückt, Ziehen mit rechts dreht. Pfeiltasten drehen, Leertaste drückt.|Appuie ou frotte avec un doigt. Rapproche deux doigts pour presser, écarte-les pour étirer. Fais glisser le fond pour tourner. Clic gauche pour presser, glisser avec le bouton droit pour tourner. Flèches pour tourner, espace pour presser.
单指轻戳捏捏，贴着表面滑动就能揉。把两根手指放在捏捏两侧，合拢挤压，向两边拉开就能拉伸。想换个角度，从空白处拖动。|Poke with one finger or slide it across the surface to knead. Put two fingers on opposite sides, then pinch to squeeze or spread to stretch. Drag the empty space to turn the toy.|單指輕戳，貼著表面滑動就能揉。把兩根手指放在兩側，合攏擠壓、分開拉伸。拖曳空白處可以轉動視角。|指一本でつついたり、表面をなぞってこねたりできます。両側から二本指で挟み、閉じると押しつぶし、開くと伸ばせます。余白をドラッグすると回転します。|Toca con un dedo o deslízalo para amasar. Pon dos dedos a los lados: júntalos para apretar y sepáralos para estirar. Arrastra el fondo para girar el juguete.|Tippe mit einem Finger oder streiche über die Oberfläche, um sie zu kneten. Drücke zwei Finger von beiden Seiten zusammen oder ziehe sie zum Dehnen auseinander. Ziehe am Hintergrund, um die Ansicht zu drehen.|Tapote avec un doigt ou fais-le glisser pour pétrir. Pose deux doigts de chaque côté, puis rapproche-les pour presser ou écarte-les pour étirer. Fais glisser le fond pour tourner le jouet.
在破口来回揉，可以把碎壳揉进夹心。两处破口捏到一起会黏住。|Rub an opening to knead shell flakes into the core. Pinch two exposed sticky spots together to make them stick.|在裂口來回揉，可以把碎殼揉進內芯。把兩處露出的黏芯捏在一起就會黏住。|割れ目をこすると殻のかけらが中身に練り込まれます。粘りのある中身同士を押し合わせるとくっつきます。|Frota una grieta para mezclar los trozos de capa con el relleno. Junta dos partes pegajosas al descubierto para unirlas.|Reibe an einem Riss, um die Splitter in die Füllung zu kneten. Drücke zwei freiliegende klebrige Stellen zusammen, damit sie haften.|Frotte une fissure pour incorporer les éclats au cœur. Presse deux parties collantes à découvert l’une contre l’autre pour les souder.
鼠标左键捏压，右键拖动转视角。也可以用方向键转动、空格捏压。|Left-click to squeeze. Drag with the right button to rotate. You can also turn with the arrow keys and squeeze with Space.|滑鼠左鍵捏壓，右鍵拖曳轉動視角。也可以用方向鍵轉動、空白鍵捏壓。|左クリックで押し、右ドラッグで回転。矢印キーで回転、スペースキーで押すこともできます。|Aprieta con el botón izquierdo y gira arrastrando con el derecho. También puedes girar con las flechas y apretar con la barra espaciadora.|Drücke mit der linken Maustaste und ziehe mit der rechten zum Drehen. Alternativ drehst du mit den Pfeiltasten und drückst mit der Leertaste.|Presse avec le bouton gauche et fais tourner avec le bouton droit enfoncé. Tu peux aussi tourner avec les flèches et presser avec la barre d’espace.
随配|Surprise me|隨配|おまかせ|Sorpresa|Zufällig|Au hasard
本色|Original|本色|元の色|Original|Original|D’origine
自定义颜色|Custom color|自訂顏色|好きな色|Color personalizado|Eigene Farbe|Couleur personnalisée
自定义外壳色|Custom shell color|自訂外殼色|好きな殻の色|Color personalizado de la capa|Eigene Hüllenfarbe|Couleur de coque personnalisée
自定义内芯色|Custom core color|自訂內芯色|好きな中身の色|Color personalizado del relleno|Eigene Füllungsfarbe|Couleur de cœur personnalisée
白桃|White peach|白桃|白桃|Melocotón blanco|Weißer Pfirsich|Pêche blanche
草莓|Strawberry|草莓|いちご|Fresa|Erdbeere|Fraise
可可球|Cocoa ball|可可球|ココアボール|Bola de cacao|Kakaokugel|Boule de cacao
软心砖|Soft brick|軟心磚|ふんわりブロック|Bloque blando|Weicher Baustein|Brique moelleuse
奶团|Milk bun|奶糰|ミルクまんじゅう|Bollito de leche|Milchbrötchen|Brioche au lait
小西瓜|Mini watermelon|小西瓜|ミニすいか|Mini sandía|Mini-Wassermelone|Mini-pastèque
卷纹奶糖|Swirled milk candy|捲紋奶糖|うずまきミルク飴|Caramelo de leche en espiral|Gedrehtes Milchbonbon|Bonbon au lait torsadé
星星糖|Star candy|星星糖|星のキャンディ|Caramelo de estrella|Sternbonbon|Bonbon étoilé
梅花糕|Plum blossom cake|梅花糕|梅の花のお菓子|Pastel de flor de ciruelo|Pflaumenblütenkuchen|Gâteau fleur de prunier
焦糖布丁|Caramel pudding|焦糖布丁|カラメルプリン|Flan de caramelo|Karamellpudding|Flan au caramel
扇贝糖|Seashell candy|扇貝糖|貝殻キャンディ|Caramelo de concha|Muschelbonbon|Bonbon coquillage
小柠檬|Little lemon|小檸檬|ミニレモン|Limoncito|Kleine Zitrone|Petit citron
星穹列车|Astral Express|星穹列車|星穹列車|Expreso Astral|Astralexpress|Astral Express
咸鸭蛋|Salted duck egg|鹹鴨蛋|塩漬けのアヒル卵|Huevo de pato salado|Gesalzenes Entenei|Œuf de cane salé
咸鸭蛋黄|Salted egg yolk|鹹鴨蛋黃|塩漬け卵の黄身|Yema salada|Gesalzenes Eigelb|Jaune d’œuf salé
布丁弹弹|Bouncy pudding|布丁彈彈|ぷるぷるプリン|Flan saltarín|Wackelpudding|Flan rebondissant
星环飞碟|Orbital saucer|星環飛碟|星環の円盤|Platillo orbital|Orbitale Untertasse|Soucoupe orbitale
薄脆壳|Thin shell|薄脆殼|薄いパリパリ殻|Capa fina|Dünne Hülle|Coque fine
蜡脆壳|Classic wax shell|蠟脆殼|定番のワックス殻|Capa clásica de cera|Klassische Wachshülle|Coque de cire classique
厚脆壳|Thick shell|厚脆殼|厚い殻|Capa gruesa|Dicke Hülle|Coque épaisse
黏性橡皮泥|Sticky clay|黏性橡皮泥|くっつく粘土|Plastilina pegajosa|Klebrige Knete|Pâte à modeler collante
慢回弹绵芯|Slow-rise foam|慢回彈綿芯|ゆっくり戻るスポンジ|Espuma de recuperación lenta|Langsam rückfedernder Schaum|Mousse à mémoire de forme
拉伸黏芯|Stretchy slime|彈性黏芯|のびるスライム|Slime elástico|Dehnbarer Schleim|Slime extensible
{shape}泥芯|{shape} · clay|{shape}泥芯|{shape}・粘土|{shape} · plastilina|{shape} · Knete|{shape} · pâte à modeler
{shape}软芯|{shape} · foam|{shape}軟芯|{shape}・スポンジ|{shape} · espuma|{shape} · Schaum|{shape} · mousse
{shape}拉丝|{shape} · slime|{shape}拉絲|{shape}・スライム|{shape} · slime|{shape} · Schleim|{shape} · slime
奶霜薄蜡|Milk cream · thin wax|奶霜薄蠟|ミルククリーム・薄殻|Crema de leche · capa fina|Milchcreme · dünnes Wachs|Crème de lait · cire fine
蜜桃厚蜡|Sweet peach · thick wax|蜜桃厚蠟|桃クリーム・厚殻|Melocotón · capa gruesa|Pfirsich · dickes Wachs|Pêche douce · cire épaisse
玫瑰|Rose|玫瑰|ローズ|Rosa|Rosenrot|Rose
蜜桃|Peach|蜜桃|ピーチ|Melocotón|Pfirsich|Pêche
柑橘|Tangerine|柑橘|みかん|Mandarina|Mandarine|Mandarine
琥珀|Amber|琥珀|琥珀|Ámbar|Bernstein|Ambre
柠檬|Lemon|檸檬|レモン|Limón|Zitronengelb|Citron
青提|Green grape|青提|青ぶどう|Uva verde|Grüne Traube|Raisin vert
薄荷|Mint|薄荷|ミント|Menta|Minze|Menthe
湖蓝|Lake blue|湖藍|湖の青|Azul lago|Seeblau|Bleu lac
蓝莓|Blueberry|藍莓|ブルーベリー|Arándano|Heidelbeere|Myrtille
葡萄|Grape|葡萄|ぶどう|Uva|Traube|Raisin
奶白|Milk white|奶白|ミルクホワイト|Blanco leche|Milchweiß|Blanc lait
可可|Cocoa|可可|ココア|Cacao|Kakao|Cacao
夹心黏住了|The core stuck together|內芯黏住了|中身がくっついた|El relleno se ha pegado|Die Füllung klebt zusammen|Le cœur s’est recollé
已重捏|Ready to squeeze again|已重新塑形|元に戻しました|Listo para volver a apretar|Wieder in Form|Prêt à être pressé
请输入完整的配方种子。|Enter a complete recipe seed.|請輸入完整的配方種子。|レシピのシードをすべて入力してください。|Introduce la semilla completa de la receta.|Gib den vollständigen Rezept-Seed ein.|Saisis la graine complète de la recette.
已用黏性橡皮泥重建旧配方|Old recipe restored with sticky clay|已用黏性橡皮泥重建舊配方|旧レシピを粘土で再現しました|Receta antigua recreada con plastilina|Altes Rezept mit Knete wiederhergestellt|Ancienne recette recréée avec de la pâte à modeler
无法载入 3D 场景。请用支持 WebGL 2 的浏览器，并启用硬件加速。|The 3D scene could not load. Use a browser with WebGL 2 and enable hardware acceleration.|無法載入 3D 場景。請使用支援 WebGL 2 的瀏覽器並啟用硬體加速。|3Dシーンを読み込めません。WebGL 2 対応のブラウザーでハードウェアアクセラレーションを有効にしてください。|No se pudo cargar la escena 3D. Usa un navegador con WebGL 2 y activa la aceleración por hardware.|Die 3D-Szene konnte nicht geladen werden. Verwende einen Browser mit WebGL 2 und aktiviere die Hardwarebeschleunigung.|Impossible de charger la scène 3D. Utilise un navigateur compatible WebGL 2 et active l’accélération matérielle.
正在恢复 3D 场景…|Restoring the 3D scene…|正在還原 3D 場景…|3Dシーンを復元中…|Restaurando la escena 3D…|3D-Szene wird wiederhergestellt…|Restauration de la scène 3D…
初次破壳|First crack|初次破殼|はじめてのひび|Primera grieta|Der erste Riss|Première fissure
捏裂一块脆壳|Crack a piece of shell|捏裂一塊脆殼|殻にひびを入れる|Agrieta un trozo de capa|Bringe ein Stück Hülle zum Reißen|Fissure un morceau de coque
夹心冒头|Peek inside|內芯探頭|中身が見えた|Asoma el relleno|Ein Blick ins Innere|Coucou, le cœur
挤出一次夹心|Expose the core once|擠出一次內芯|中身をのぞかせる|Descubre el relleno una vez|Lege die Füllung einmal frei|Fais apparaître le cœur une fois
配方师|Recipe maker|配方師|レシピ職人|Autor de recetas|Rezeptmeister|Créateur de recettes
生成三份配方|Create three workshop recipes|製作三份配方|工房でレシピを3個作る|Crea tres recetas en el taller|Erstelle drei Werkstattrezepte|Crée trois recettes à l’atelier
百裂纹|A hundred cracks|百裂紋|百のひび|Cien grietas|Hundert Risse|Cent fissures
裂纹收藏家|Crack collector|裂紋收藏家|ひびコレクター|Coleccionista de grietas|Risssammler|Collection de fissures
十万声脆响|A hundred thousand cracks|十萬聲脆響|十万のひび|Cien mil grietas|Hunderttausend Risse|Cent mille fissures
累计捏出 {n} 道新裂纹|Make {n} new cracks in total|累計捏出 {n} 道新裂紋|新しいひびを累計{n}か所作る|Abre {n} grietas en total|Erzeuge insgesamt {n} neue Risse|Forme {n} nouvelles fissures au total
指尖图鉴|Fingertip collection|指尖圖鑑|指先の図鑑|Colección táctil|Zum Anfassen|Du bout des doigts
亲手捏过 {n} 种造型|Squeeze {n} different shapes|親手捏過 {n} 種造型|{n}種類の形を押して遊ぶ|Aprieta {n} formas distintas|Drücke {n} verschiedene Formen|Presse {n} formes différentes
小小调配台|Mixing bench|小小調配台|小さな調合台|Mesa de mezclas|Mischtisch|Table de création
千份手作|A thousand creations|千份手作|千の手作り|Mil creaciones|Tausend Kreationen|Mille créations
在工坊累计制作 {n} 份配方|Make {n} workshop recipes in total|在工坊累計製作 {n} 份配方|工房で累計{n}個のレシピを作る|Crea {n} recetas en el taller|Erstelle insgesamt {n} Werkstattrezepte|Crée {n} recettes à l’atelier
合在一起|Stuck together|合在一起|ぴったりくっついた|Bien pegado|Hält zusammen|Ça colle
黏合高手|Master mender|黏合高手|くっつけ名人|Manos pegajosas|Klebekünstler|As du raccord
让两处破口黏合 {n} 次|Join two exposed sticky spots {n} times|讓兩處裂口黏合 {n} 次|割れ目の中身を{n}回くっつける|Une dos zonas pegajosas {n} veces|Verbinde {n}-mal zwei klebrige Stellen|Ressoude deux parties collantes {n} fois
不知不觉一小时|Where did the hour go?|不知不覺一小時|いつのまにか一時間|Una hora sin darte cuenta|Schon eine Stunde?|Déjà une heure
指尖老友|Old friends|指尖老友|指先のなじみ|Viejos amigos|Alte Freunde|De vieux amis
百小时的陪伴|A hundred hours together|百小時的陪伴|いっしょに百時間|Cien horas juntos|Hundert Stunden zusammen|Cent heures ensemble
累计动手玩 {n} 小时|Play actively for {n} h in total|累計動手玩 {n} 小時|実際に操作した時間が累計{n}時間|Acumula {n} h de juego activo|Spiele insgesamt {n} Std. aktiv|Cumule {n} h de jeu actif`.split("\n").map(line=>{
 const columns=line.split("|");return [columns[0],columns];
}));
let language="zh-CN";
try{
 const saved=localStorage.getItem("yard-language");
 if(gameLanguages.includes(saved))language=saved;
}catch{}
function tr(source,values={}){
 const translated=messages.get(source)?.[gameLanguages.indexOf(language)]??source;
 return translated.replace(/\{(\w+)\}/g,(token,key)=>values[key]??token);
}
function toyName(r){
 if(messages.has(r.title))return tr(r.title);
 return tr("{shape}"+materials[r.fill].suffix,{shape:tr(varieties[r.shape].fruit)});
}
