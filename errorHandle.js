// 將錯誤處理拆成獨立模組以便重複使用
function errorHandle(res) {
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
    // 設定回應的表頭
    res.writeHead(400, headers);
    // 設定回應要傳送的資料
    res.write(JSON.stringify({
        "status": "false",
        "message": "欄位未填寫正確，或無此 todo id",
    }));
    // 送出回應並結束
    res.end();
}

module.exports = errorHandle;