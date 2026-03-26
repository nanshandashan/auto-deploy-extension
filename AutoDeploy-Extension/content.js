// Auto Deploy v2.0 - Content Script
// 自动查找并点击部署按钮

console.log('🚀 Auto Deploy v2.0 已启动...');

let currentKeywords = ['bld', 'deploy', 'build', '部署', '构建'];

// 监听来自 popup 的消息
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.action === 'clickDeploy') {
        currentKeywords = message.keywords || currentKeywords;
        findAndClickDeployButton();
        sendResponse({ success: true });
    }
});

// 查找并点击部署按钮
function findAndClickDeployButton() {
    console.log('🔍 正在查找部署按钮...');
    console.log('关键词:', currentKeywords);
    
    // 等待页面加载完成
    if (document.readyState !== 'complete') {
        window.addEventListener('load', () => {
            setTimeout(findAndClickDeployButton, 2000);
        });
        return;
    }
    
    let clicked = false;
    
    // 策略1: 查找按钮元素
    const buttons = document.querySelectorAll('button, a, [role="button"], input[type="submit"]');
    
    for (const btn of buttons) {
        const text = (btn.textContent || btn.value || '').toLowerCase().trim();
        const title = (btn.title || '').toLowerCase();
        const id = (btn.id || '').toLowerCase();
        const className = (btn.className || '').toLowerCase();
        const ariaLabel = (btn.getAttribute('aria-label') || '').toLowerCase();
        
        for (const keyword of currentKeywords) {
            const kw = keyword.toLowerCase().trim();
            
            if (text === kw || 
                text.includes(kw) ||
                title.includes(kw) ||
                id.includes(kw) ||
                className.includes(kw) ||
                ariaLabel.includes(kw)) {
                
                console.log('✅ 找到按钮:', text);
                btn.click();
                clicked = true;
                showNotification(`🚀 已点击: ${text}`);
                return;
            }
        }
    }
    
    // 策略2: 查找包含关键词的文本节点
    if (!clicked) {
        const walker = document.createTreeWalker(
            document.body,
            NodeFilter.SHOW_TEXT,
            null,
            false
        );
        
        while (walker.nextNode()) {
            const node = walker.currentNode;
            const text = node.textContent.trim().toLowerCase();
            
            for (const keyword of currentKeywords) {
                const kw = keyword.toLowerCase().trim();
                
                if (text === kw) {
                    // 尝试点击父元素
                    let parent = node.parentElement;
                    while (parent && parent.tagName !== 'BODY') {
                        if (parent.tagName === 'BUTTON' || 
                            parent.tagName === 'A' ||
                            parent.getAttribute('role') === 'button' ||
                            parent.querySelector('button')) {
                            
                            const btn = parent.querySelector('button') || parent;
                            btn.click();
                            clicked = true;
                            showNotification(`🚀 已点击: ${text}`);
                            return;
                        }
                        parent = parent.parentElement;
                    }
                }
            }
        }
    }
    
    // 策略3: 查找特定 class 或 id
    if (!clicked) {
        const selectors = [
            '[class*="bld"]',
            '[class*="deploy"]',
            '[class*="build"]',
            '[id*="bld"]',
            '[id*="deploy"]',
            '[id*="build"]',
            '[class*="deploy-btn"]',
            '[class*="build-btn"]',
            '[class*="run"]',
            '[class*="start"]'
        ];
        
        for (const selector of selectors) {
            try {
                const el = document.querySelector(selector);
                if (el) {
                    el.click();
                    clicked = true;
                    showNotification(`🚀 已点击: ${selector}`);
                    return;
                }
            } catch (e) {
                // 忽略无效选择器
            }
        }
    }
    
    if (!clicked) {
        showNotification('⚠️ 未找到部署按钮，请手动点击', 'warning');
    }
}

// 显示通知
function showNotification(message, type = 'success') {
    const colors = {
        success: '#4ecdc4',
        warning: '#ffe66d',
        error: '#ff6b6b'
    };
    
    const notification = document.createElement('div');
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        padding: 15px 25px;
        background: ${colors[type]};
        color: #1a1a2e;
        border-radius: 10px;
        font-size: 16px;
        font-weight: bold;
        z-index: 999999;
        box-shadow: 0 4px 20px rgba(0,0,0,0.3);
        animation: slideIn 0.3s ease;
    `;
    notification.textContent = message;
    
    // 添加动画样式
    if (!document.getElementById('auto-deploy-notification-style')) {
        const style = document.createElement('style');
        style.id = 'auto-deploy-notification-style';
        style.textContent = `
            @keyframes slideIn {
                from { transform: translateX(100%); opacity: 0; }
                to { transform: translateX(0); opacity: 1; }
            }
            @keyframes fadeOut {
                from { opacity: 1; }
                to { opacity: 0; }
            }
        `;
        document.head.appendChild(style);
    }
    
    document.body.appendChild(notification);
    
    // 3秒后移除
    setTimeout(() => {
        notification.style.animation = 'fadeOut 0.3s ease forwards';
        setTimeout(() => notification.remove(), 300);
    }, 3000);
}

console.log('✅ Auto Deploy Content Script 加载完成');
