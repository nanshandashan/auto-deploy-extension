// Auto Deploy v2.0 - Background Script

console.log('🚀 Auto Deploy v2.0 后台服务已启动');

// 监听安装事件
chrome.runtime.onInstalled.addListener(() => {
    console.log('✅ Auto Deploy v2.0 安装成功！');
});

// 监听消息
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.action === 'getProjects') {
        // 处理获取项目请求
        sendResponse({ success: true });
    }
});

console.log('✅ Background Script 加载完成');
