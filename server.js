// 用來在 Node.js 裡建立 http 伺服器、接收請求（req）並回傳回應（res）
const http = require("http");
// 用來在 Node.js 裡建立一個 uuid
const { v4: uuidv4 } = require('uuid');
// 導入錯誤處理的模組以便重複使用
const errorHandle = require("./errorHandle.js");
// 建立一個 todos 陣列用來存放代辦事項
const todos = [];

const requestListener = (req, res) => {

const headers = {
    // 設定 CORS 跨域請求所允許的 request headers
    /*
    1. Content-Type
    前端常用 Content-Type: application/json 送 JSON。

    2. Authorization
    常見放 JWT / Bearer token

    範例：
    Authorization: Bearer <token>

    3. Content-Length
    通常瀏覽器/底層會自己處理，前端很少手動設。

    4. X-Requested-With
    在傳統的 AJAX 通常用來標示「這是 XHR 請求」，現代 fetch 不需要
    */
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, Content-Length,X-Requested-With',
    // 設定 CORS（Cross-Origin Resource Sharing，跨來源資源共用）跨域請求允許「任何來源」的網站呼叫該 API
    'Access-Control-Allow-Origin': '*',
    // 設定 CORS 跨域請求所允許的 HTTP 方法
    'Access-Control-Allow-Methods': 'PATCH, POST, GET,OPTIONS,DELETE',
    // 告訴瀏覽器或前端，回應內容是 JSON
    'Content-Type': 'application/json'
}

    // 建立 body 準備累積文字內容
    let body = "";
    // 監聽 data 事件，每收到一段資料就觸發一次
    /*
    POST 的 body 會隨網路封包陸續到達，不會一次收到完整資料，
    而是被切割成一段一段的 chunk，也就是該次 data 事件送來的一小段資料。
    */
    req.on("data", chunk => {
        body += chunk;
    })

    // 取得所有待辦
    if (req.url === "/todos" && req.method === "GET") {
        // 設定回應的表頭
        /*
        1. res.setHeader(name, value)
        - 預先設定「單一」Header，不會立刻送出。
        - 可呼叫多次，設定值會先暫存在 Response 物件內部。
        - 只要回應頭尚未送出（尚未呼叫 writeHead，也尚未開始 write / end），通常都能反覆修改。
        - 常見用途：在回傳內容之前，逐步把 header 組裝完成。

        範例：
        res.setHeader("Content-Type", "text/plain; charset=utf-8");
        res.setHeader("X-Powered-By", "YuLing");

        2. res.writeHead(statusCode[, statusMessage][, headers])
        - 一次設定「狀態碼」＋「多個 Header」，並準備送出回應頭（等同把 header 鎖定）。
        - 呼叫後再嘗試修改 header 通常會出現錯誤或無效。
        - 常見用途：想用一行完成「狀態碼 + 一次性 header 設定」，流程更集中。

        範例：
        res.writeHead(201, "Created", {
          "Content-Type": "application/json; charset=utf-8",
          "Location": "/api/products/123",
        });
        */
        res.writeHead(200, headers);
        // 設定回應要傳送的資料
        /*
        為何要用 JSON.stringify()?
        HTTP 回應本質上就是「送出一串位元資料」，res.write() 只能寫入「字串或 Buffer 位元資料」。
        如果要送出去的是 JavaScript 物件，必須先把物件「序列化」成 JSON 字串，才能寫進 response。
        */
        res.write(JSON.stringify({
            "status": "success",
            "data": todos,
        }));
        // 送出回應並結束
        /*
        res.end()
        發送回應物件並結束連線
        */
        res.end();
    }

    // 新增單筆待辦
    else if (req.url === "/todos" && req.method === "POST") {
        // 監聽 end 事件，當所有資料接收完畢觸發
        req.on("end", () => {
            // 透過 try catch 區塊確認 req.body 是否為 JSON 格式
            try {
                // 將組裝完成的 body 解析為物件後取出 title
                const title = JSON.parse(body).title;
                // 透過條件式確認物件是否有 title 屬性
                if (title !== undefined) {
                    // 將 title 加上 uuid 後組裝成 todo 物件
                    const todo = {
                        title: title,
                        id: uuidv4()
                    }
                    todos.push(todo);
                    // 設定回應的表頭
                    res.writeHead(200, headers);
                    // 設定回應要傳送的資料
                    res.write(JSON.stringify({
                        "status": "success",
                        "data": todos,
                    }));
                    // 送出回應並結束
                    res.end();
                }
                else {
                    // 錯誤處理的模組
                    errorHandle(res);
                }

            }
            catch (error) {
                // 錯誤處理的模組
                errorHandle(res);
            }

        })
    }

    // 刪除所有待辦
    else if (req.url === "/todos" && req.method === "DELETE") {
        // 透過將陣列的長度指定為 0 來刪除所有元素
        /*
        已經被 const 宣告的陣列不能重新賦值，
        不能用 todos = []，
        但可以透過 arr.length = 0 刪除所有元素
        */
        todos.length = 0;
        // 設定回應的表頭
        res.writeHead(200, headers);
        // 設定回應要傳送的資料
        res.write(JSON.stringify({
            "status": "success",
            "data": todos,
        }));
        // 送出回應並結束
        res.end();
    }

    // 刪除單筆待辦
    /*
    透過 startsWith 判斷 /todos 是否後面帶有 /，
    有的話代表是刪除單筆待辦的路由。
    */
    else if (req.url.startsWith("/todos/") && req.method === "DELETE") {
        // 透過 slice 從路徑取出 id（也可透過 split）
        const id = req.url.slice(7);
        // 透過 findIndex 找出符合 id 的那筆 todo 在陣列中的 index
        const index = todos.findIndex((item, index, array) => { return item.id === id});
        // 透過條件式確認有找到相符 id（如果 index 為 -1 代表不存在）
        if (index !== -1) {
            // 透過 splice 進行陣列的剪接
            todos.splice(index, 1);
            // 設定回應的表頭
            res.writeHead(200, headers);
            // 設定回應要傳送的資料
            res.write(JSON.stringify({
                "status": "success",
                "data": todos,
            }));
            // 送出回應並結束
            res.end();
        }
        else {
            // 錯誤處理的模組
            errorHandle(res);
        }

    }

    // 編輯單筆待辦
    else if (req.url.startsWith("/todos/") && req.method === "PATCH") {
        // 監聽 end 事件，當所有資料接收完畢觸發
        req.on("end", () => {
            // 透過 try catch 區塊確認 req.body 是否為 JSON 格式
            try {
                // 將組裝完成的 body 解析為物件後取出 title
                const title = JSON.parse(body).title;
                // 透過條件式確認物件是否有 title 屬性
                if (title !== undefined) {
                // 透過 slice 從路徑取出 id（也可透過 split("/").pop()）
                const id = req.url.slice(7);
                // 透過 findIndex 找出符合 id 的那筆 todo 在陣列中的 index
                const index = todos.findIndex((item, index, array) => { return item.id === id});
                // 透過條件式確認有找到相符 id（如果 index 為 -1 代表不存在）
                    if (index !== -1) {
                        // 將目標待辦的標題進行編輯
                        todos[index].title = title;
                        // 設定回應的表頭
                        res.writeHead(200, headers);
                        // 設定回應要傳送的資料
                        res.write(JSON.stringify({
                            status: "success",
                            data: todos,
                        }));
                        // 送出回應並結束
                        res.end();
                    }
                    else {
                        // 錯誤處理的模組
                        errorHandle(res);
                    }
                }
                else {
                    // 錯誤處理的模組
                    errorHandle(res);
                }

            }
            catch (error) {
                // 錯誤處理的模組
                errorHandle(res);
            }

        })

    }

    // 設定預檢（preflight）的回應
    /*
    當前端在瀏覽器中發出跨來源（Cross-Origin） 請求，
    同時該請求屬於「非簡單請求」時，瀏覽器會先送一個 OPTIONS 請求（preflight），
    確認伺服器是否允許這個跨域請求的 方法（method）、標頭（headers） 等。
    只有 preflight 通過後，瀏覽器才會真的送出前端原本請求的 PUT / PATCH / DELETE ...。
    */
    else if (req.method === "OPTIONS") {
        // 預檢只要回標頭即可，不需要 body
        res.writeHead(200, headers);
        // 送出回應並結束
        res.end();
    }

    else {
        // 設定回應的表頭
        res.writeHead(404, headers);
        // 設定回應要傳送的資料
        res.write(JSON.stringify({
            "status": "false",
            "message": "無此網站路由",
        }));
        // 送出回應並結束
        res.end();
    }
}

// 建立一個 http 伺服器的實例
/*
http.createServer()
針對每個請求， callback 函式會執行並帶有兩個參數
req - 請求物件，也就是傳進來的資料
res - 回應物件，也就是要回傳的資料
*/
const server = http.createServer(requestListener);

// 啟動伺服器並監聽特定 port
/*
本機：通常用 http://localhost:PORT 連，這案例是 http://localhost:3000
雲端：外部真正的網址通常不是 localhost，而是平台給的 domain
透過將 PORT 印出，可以確認有沒有用到平台指定的 PORT
*/
server.listen(process.env.PORT || 3005);