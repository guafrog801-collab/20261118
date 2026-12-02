let idleSheet; // 載入角色靜止狀態的六格精靈圖
let runSheet; // 載入角色奔跑狀態的三格精靈圖
let effectSheet; // 載入九格特效精靈圖
let explosionSound; // 載入特效播放時使用的爆破音效
let backgroundImage; // 載入作業資料夾中現有的背景圖片
let backgroundCameraX = 0; // 記錄背景場景目前的水平視角位置
let backgroundTileWidth = 0; // 記錄每張背景圖片縮放後的寬度
let backgroundTileHeight = 0; // 記錄每張背景圖片縮放後的高度
let backgroundY = 0; // 記錄背景垂直置中的繪製位置
let characterX = 0; // 記錄角色目前的水平位置
let animationFrame = 0; // 記錄目前播放的精靈格數
let lastFrameTime = 0; // 記錄上次切換動畫格的時間
let previousMovingState = false; // 記錄上一畫格是否正在移動
let facingRight = false; // 記錄角色是否面向右方
let effectPlaying = false; // 記錄到達背景右側終點後是否正在播放特效
let effectStartTime = 0; // 記錄特效開始播放的時間
const animationInterval = 120; // 設定動畫每格播放的毫秒數
const backgroundSpeed = 3; // 設定背景每次繪製時的移動速度
const effectFrameCount = 9; // 設定特效精靈圖的格數
const effectDuration = 3000; // 設定特效完整播放一次的時間為三秒
function preload() { // 在畫布建立前載入所有圖片
  idleSheet = loadImage("1/stop/stop1.png"); // 載入六格靜止精靈表
  runSheet = loadImage("1/run/run1.png"); // 載入三格奔跑精靈表
  effectSheet = loadImage("3/effect/effect.png"); // 載入資料夾內實際存在的九格特效精靈圖
  explosionSound = loadSound("explosion.mp3"); // 載入作業資料夾中的爆破音效
  backgroundImage = loadImage("bg.jpg"); // 使用資料夾內實際存在的 JPG 背景圖
} // 結束圖片載入函式
function keyPressed() { // 在使用者按鍵時啟用瀏覽器音訊播放
  if (keyCode === LEFT_ARROW || keyCode === RIGHT_ARROW) { // 只在按下左右方向鍵時啟用音訊
    userStartAudio(); // 依瀏覽器規範從使用者操作啟動音訊環境
  } // 結束音訊啟用按鍵判斷
} // 結束方向鍵音訊啟用函式
function setup() { // 設定畫布與繪圖環境
  createCanvas(windowWidth, windowHeight); // 建立符合目前視窗大小的全螢幕畫布
  imageMode(CORNER); // 使用圖片左上角作為繪製座標
  updateBackgroundLayout(); // 依畫布尺寸計算背景圖片的等比例顯示大小
  backgroundCameraX = backgroundTileWidth; // 將視角初始定位在中間那張背景圖片
  characterX = width / 2; // 將角色初始位置設在畫布水平中央
} // 結束畫布設定函式
function updateBackgroundLayout() { // 依畫布大小更新背景圖片尺寸與位置
  const backgroundScale = max(width / backgroundImage.width, height / backgroundImage.height); // 以等比例縮放讓背景覆蓋整個畫布
  backgroundTileWidth = backgroundImage.width * backgroundScale; // 計算單張背景縮放後的寬度
  backgroundTileHeight = backgroundImage.height * backgroundScale; // 計算單張背景縮放後的高度
  backgroundY = (height - backgroundTileHeight) / 2; // 將背景垂直置中裁切
} // 結束背景版面更新函式
function windowResized() { // 視窗尺寸改變時同步調整畫布
  const oldCameraRange = max(0, backgroundTileWidth * 3 - width); // 計算縮放前背景場景可移動的總距離
  const cameraProgress = oldCameraRange > 0 ? backgroundCameraX / oldCameraRange : 0; // 記錄視角在場景中的相對位置
  const characterProgress = width > 0 ? characterX / width : 0.5; // 記錄角色在畫布中的相對位置
  resizeCanvas(windowWidth, windowHeight); // 將畫布調整至最新的視窗寬高
  updateBackgroundLayout(); // 依新的畫布尺寸重新計算背景圖片大小
  backgroundCameraX = cameraProgress * max(0, backgroundTileWidth * 3 - width); // 保持視角在場景中的相對位置
  characterX = constrain(characterProgress * width, 0, width); // 保持角色在畫布中的相對位置
} // 結束視窗尺寸調整函式
function draw() { // 每一畫格更新並繪製動畫
  const movingRight = keyIsDown(RIGHT_ARROW); // 判斷是否按住鍵盤右鍵
  const movingLeft = keyIsDown(LEFT_ARROW); // 判斷是否按住鍵盤左鍵
  const isMoving = movingRight || movingLeft; // 判斷是否正在按住任一方向鍵
  const direction = movingRight ? 1 : movingLeft ? -1 : 0; // 決定背景移動方向並以右鍵優先
  const activeSheet = isMoving ? runSheet : idleSheet; // 移動時使用奔跑圖，否則使用靜止圖
  const frameCountInSheet = isMoving ? 3 : 6; // 奔跑使用三格，靜止使用六格
  const sourceFrameWidth = activeSheet.width / frameCountInSheet; // 計算精靈表中每格的來源寬度
  const sourceFrameHeight = activeSheet.height; // 取得精靈表每格的來源高度
  const characterHeight = height / 5; // 將角色顯示高度設為畫布高度的五分之一
  const characterWidth = characterHeight * sourceFrameWidth / sourceFrameHeight; // 按照來源比例計算角色寬度
  const characterY = height - characterHeight; // 將角色底部對齊畫布底部
  const characterCenterX = width / 2; // 計算整個視窗的水平中央位置
  const characterMinX = characterWidth / 2; // 計算角色中心可抵達的最左位置
  const characterMaxX = width - characterWidth / 2; // 計算角色中心可抵達的最右位置
  const cameraMinX = 0; // 設定背景場景最左端對齊視窗左邊時的視角位置
  const cameraMaxX = max(cameraMinX, backgroundTileWidth * 3 - width); // 設定背景場景最右端對齊視窗右邊時的視角位置
  const now = millis(); // 取得目前動畫時間
  if (isMoving !== previousMovingState) { // 在靜止與移動狀態切換時重新開始動畫
    animationFrame = 0; // 從目前狀態的第一格開始播放
    lastFrameTime = now; // 避免切換狀態時立刻跳過第一格
    previousMovingState = isMoving; // 記錄目前的移動狀態
  } // 結束動畫狀態切換處理
  if (isMoving) { // 按住方向鍵時更新背景與角色朝向
    facingRight = movingRight; // 按右鍵時水平翻轉朝右，按左鍵時維持原本方向
    if (abs(characterX - characterCenterX) > 0.001) { // 角色未在視窗中央時先移動角色
      if (direction > 0) { // 按右鍵時決定角色的水平移動目標
        const rightTargetX = characterX < characterCenterX ? characterCenterX : characterMaxX; // 先回到中央或繼續朝右側邊界移動
        characterX = min(rightTargetX, characterX + backgroundSpeed); // 移動角色但不越過中央或視窗右邊界
      } else { // 按左鍵時決定角色的水平移動目標
        const leftTargetX = characterX > characterCenterX ? characterCenterX : characterMinX; // 先回到中央或繼續朝左側邊界移動
        characterX = max(leftTargetX, characterX - backgroundSpeed); // 移動角色但不越過中央或視窗左邊界
      } // 結束角色回到中央或移向邊界的判斷
    } else { // 角色位於視窗中央時才移動背景場景
      let remainingMovement = backgroundSpeed; // 設定本畫格尚可移動的距離
      if (direction > 0 && backgroundCameraX < cameraMaxX) { // 往右時優先將背景向左移動
        const backgroundMovement = min(remainingMovement, cameraMaxX - backgroundCameraX); // 計算背景到達右邊界前可移動的距離
        backgroundCameraX += backgroundMovement; // 將視角向右移動以呈現背景向左移動
        remainingMovement -= backgroundMovement; // 扣除已用於移動背景的距離
        if (backgroundCameraX >= cameraMaxX && !effectPlaying) { // 背景首次抵達最右終點時啟動一次特效
          effectPlaying = true; // 開始播放抵達背景終點的特效
          effectStartTime = now; // 記錄特效的起始播放時間
          explosionSound.play(); // 同步播放一次爆破音效
        } // 結束背景終點特效觸發判斷
      } else if (direction < 0 && backgroundCameraX > cameraMinX) { // 往左時優先將背景向右移動
        const backgroundMovement = min(remainingMovement, backgroundCameraX - cameraMinX); // 計算背景到達左邊界前可移動的距離
        backgroundCameraX -= backgroundMovement; // 將視角向左移動以呈現背景向右移動
        remainingMovement -= backgroundMovement; // 扣除已用於移動背景的距離
      } // 結束背景移動方向判斷
      if (remainingMovement > 0) { // 背景到達場景邊界後才移動角色
        characterX = constrain(characterX + direction * remainingMovement, characterMinX, characterMaxX); // 移動角色並限制在畫布左右邊界內
      } // 結束場景邊界後的角色移動
    } // 結束角色移動處理
  } // 結束移動狀態更新
  if (now - lastFrameTime >= animationInterval) { // 到達動畫間隔時才切換精靈格
    animationFrame = (animationFrame + 1) % frameCountInSheet; // 循環播放目前狀態的所有精靈格
    lastFrameTime = now; // 更新上次切換動畫格的時間
  } // 結束動畫格更新
  if (effectPlaying && now - effectStartTime >= effectDuration) { // 特效播放滿三秒後停止播放
    effectPlaying = false; // 停止特效以確保只播放一次
  } // 結束特效播放時間判斷
  image(backgroundImage, -backgroundCameraX, backgroundY, backgroundTileWidth, backgroundTileHeight); // 繪製背景左側的複本
  image(backgroundImage, backgroundTileWidth - backgroundCameraX, backgroundY, backgroundTileWidth, backgroundTileHeight); // 繪製位於中央的原始背景圖片
  image(backgroundImage, backgroundTileWidth * 2 - backgroundCameraX, backgroundY, backgroundTileWidth, backgroundTileHeight); // 繪製背景右側的複本
  if (facingRight) { // 面向右方時水平翻轉角色圖片
    push(); // 暫存目前的繪圖狀態
    translate(characterX, 0); // 將翻轉基準移至角色水平位置
    scale(-1, 1); // 水平翻轉精靈圖
    image(activeSheet, -characterWidth / 2, characterY, characterWidth, characterHeight, animationFrame * sourceFrameWidth, 0, sourceFrameWidth, sourceFrameHeight); // 繪製目前的奔跑或靜止精靈格
    pop(); // 還原翻轉前的繪圖狀態
  } else { // 面向左方時維持精靈圖原本方向
    image(activeSheet, characterX - characterWidth / 2, characterY, characterWidth, characterHeight, animationFrame * sourceFrameWidth, 0, sourceFrameWidth, sourceFrameHeight); // 繪製目前的奔跑或靜止精靈格
  } // 結束角色繪製方向判斷
  if (effectPlaying) { // 背景抵達最右終點後顯示一次性特效
    const effectFrameWidth = effectSheet.width / effectFrameCount; // 計算特效精靈圖每格的來源寬度
    const effectFrame = min(effectFrameCount - 1, floor((now - effectStartTime) / effectDuration * effectFrameCount)); // 依三秒播放進度選取特效格
    const effectDisplayWidth = effectFrameWidth * 2; // 將特效每格的顯示寬度放大兩倍
    const effectDisplayHeight = effectSheet.height * 2; // 將特效的顯示高度放大兩倍
    const effectX = width * 0.75 - effectDisplayWidth / 2; // 將特效置於距離視窗右側四分之一寬的位置
    const effectY = height - effectDisplayHeight; // 將特效底部對齊視窗底部
    image(effectSheet, effectX, effectY, effectDisplayWidth, effectDisplayHeight, effectFrame * effectFrameWidth, 0, effectFrameWidth, effectSheet.height); // 繪製放大後的目前特效格
  } // 結束一次性特效繪製
} // 結束畫格更新與繪製函式
