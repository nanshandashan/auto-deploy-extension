// Auto Deploy v2.0 - Popup Script
// 支持 IndexedDB 数据库 + Test/Pre 双环境

let currentEnv = 'test';
let selectedProject = null;
let db = null;

// ========== IndexedDB 数据库操作 ==========

// 打开数据库
function openDB() {
    return new Promise((resolve, reject) => {
        const request = indexedDB.open('AutoDeployDB', 1);
        
        request.onerror = () => reject(request.error);
        request.onsuccess = () => {
            db = request.result;
            resolve(db);
        };
        
        request.onupgradeneeded = (event) => {
            const database = event.target.result;
            
            // Test 环境项目存储
            if (!database.objectStoreNames.contains('testProjects')) {
                database.createObjectStore('testProjects', { keyPath: 'id', autoIncrement: true });
            }
            
            // Pre 环境项目存储
            if (!database.objectStoreNames.contains('preProjects')) {
                database.createObjectStore('preProjects', { keyPath: 'id', autoIncrement: true });
            }
            
            // 配置存储
            if (!database.objectStoreNames.contains('config')) {
                database.createObjectStore('config', { keyPath: 'key' });
            }
        };
    });
}

// 添加项目
function addProjectToDB(env, project) {
    return new Promise((resolve, reject) => {
        const transaction = db.transaction([env + 'Projects'], 'readwrite');
        const store = transaction.objectStore(env + 'Projects');
        const request = store.add(project);
        
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
}

// 获取所有项目
function getAllProjectsFromDB(env) {
    return new Promise((resolve, reject) => {
        const transaction = db.transaction([env + 'Projects'], 'readonly');
        const store = transaction.objectStore(env + 'Projects');
        const request = store.getAll();
        
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
}

// 删除项目
function deleteProjectFromDB(env, id) {
    return new Promise((resolve, reject) => {
        const transaction = db.transaction([env + 'Projects'], 'readwrite');
        const store = transaction.objectStore(env + 'Projects');
        const request = store.delete(id);
        
        request.onsuccess = () => resolve();
        request.onerror = () => reject(request.error);
    });
}

// 保存配置
function saveConfigToDB(key, value) {
    return new Promise((resolve, reject) => {
        const transaction = db.transaction(['config'], 'readwrite');
        const store = transaction.objectStore('config');
        const request = store.put({ key, value });
        
        request.onsuccess = () => resolve();
        request.onerror = () => reject(request.error);
    });
}

// 获取配置
function getConfigFromDB(key) {
    return new Promise((resolve, reject) => {
        const transaction = db.transaction(['config'], 'readonly');
        const store = transaction.objectStore('config');
        const request = store.get(key);
        
        request.onsuccess = () => resolve(request.result?.value);
        request.onerror = () => reject(request.error);
    });
}

// ========== UI 交互 ==========

// Tab 切换
document.querySelectorAll('.tab').forEach(tab => {
    tab.addEventListener('click', () => {
        const tabName = tab.dataset.tab;
        
        // 更新 tab 样式
        document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
        
        // 更新内容显示
        document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
        
        if (tabName === 'test' || tabName === 'pre') {
            currentEnv = tabName;
            document.getElementById(`tab-${tabName}`).classList.add('active');
        } else {
            document.getElementById(`tab-${tabName}`).classList.add('active');
        }
    });
});

// 加载项目列表
async function loadProjectList(env) {
    const listId = env + 'ProjectList';
    const list = document.getElementById(listId);
    const deployBtn = document.getElementById(env + 'DeployBtn');
    
    try {
        const projects = await getAllProjectsFromDB(env + 'Projects');
        
        if (projects.length === 0) {
            list.innerHTML = '<div class="empty-state">暂无项目，请点击「添加」创建</div>';
            deployBtn.disabled = true;
            return;
        }
        
        list.innerHTML = projects.map(p => `
            <div class="project-item ${selectedProject?.id === p.id ? 'selected' : ''}" data-id="${p.id}">
                <div class="project-name">${p.name}</div>
                <div class="project-url">${p.url}</div>
                <div class="project-actions">
                    <button onclick="selectProject('${env}', ${p.id}, '${p.name}', '${p.url}')">选择</button>
                    <button onclick="deleteProject('${env}', ${p.id})" class="delete">删除</button>
                </div>
            </div>
        `).join('');
        
    } catch (error) {
        console.error('加载项目失败:', error);
        list.innerHTML = '<div class="empty-state">加载失败</div>';
    }
}

// 选择项目
function selectProject(env, id, name, url) {
    currentEnv = env;
    selectedProject = { id, name, url };
    
    document.getElementById(env + 'DeployBtn').disabled = false;
    loadProjectList(env);
}

// 删除项目
async function deleteProject(env, id) {
    if (!confirm('确定删除这个项目吗？')) return;
    
    try {
        await deleteProjectFromDB(env + 'Projects', id);
        showStatus('项目已删除', 'success');
        loadProjectList(env);
    } catch (error) {
        showStatus('删除失败', 'error');
    }
}

// 显示添加弹窗
function showAddModal(env) {
    currentEnv = env;
    document.getElementById('modalTitle').textContent = `添加 ${env.toUpperCase()} 项目`;
    document.getElementById('projectName').value = '';
    document.getElementById('projectUrl').value = '';
    document.getElementById('projectKeywords').value = '';
    document.getElementById('addModal').classList.add('active');
}

// 隐藏添加弹窗
function hideAddModal() {
    document.getElementById('addModal').classList.remove('active');
}

// 添加项目
async function addProject() {
    const name = document.getElementById('projectName').value.trim();
    const url = document.getElementById('projectUrl').value.trim();
    const keywords = document.getElementById('projectKeywords').value.trim();
    
    if (!name || !url) {
        showStatus('请填写完整信息', 'error');
        return;
    }
    
    const project = {
        name,
        url,
        keywords: keywords || 'bld,deploy,build,部署,构建',
        createdAt: new Date().toISOString()
    };
    
    try {
        await addProjectToDB(currentEnv + 'Projects', project);
        hideAddModal();
        showStatus('项目添加成功！', 'success');
        loadProjectList(currentEnv);
    } catch (error) {
        showStatus('添加失败', 'error');
    }
}

// 部署
async function deploy(env) {
    if (!selectedProject) {
        showStatus('请先选择项目', 'error');
        return;
    }
    
    showStatus('正在打开项目页面...', 'loading');
    
    try {
        // 打开项目页面
        const newTab = await chrome.tabs.create({ url: selectedProject.url, active: true });
        
        showStatus('页面已打开，等待加载...', 'loading');
        
        // 等待页面加载
        setTimeout(async () => {
            try {
                // 获取按钮关键词
                const keywords = await getConfigFromDB('buttonKeywords') || 'bld,deploy,build,部署,构建';
                
                // 发送消息给 content script
                await chrome.tabs.sendMessage(newTab.id, { 
                    action: 'clickDeploy',
                    keywords: keywords.split(',')
                });
                
                showStatus(`✅ ${env.toUpperCase()} 部署已开始...`, 'success');
            } catch (e) {
                showStatus('页面加载中，请稍候...', 'loading');
            }
        }, 3000);
        
    } catch (error) {
        showStatus('打开页面失败: ' + error.message, 'error');
    }
}

// 测试连接
async function testConnection(env) {
    try {
        const dbUrl = await getConfigFromDB(env + 'DbUrl');
        if (!dbUrl) {
            showStatus('请先配置数据库 URL', 'error');
            return;
        }
        
        showStatus('正在测试连接...', 'loading');
        
        const response = await fetch(dbUrl);
        if (response.ok) {
            showStatus('✅ 连接成功！', 'success');
        } else {
            showStatus('连接失败: ' + response.status, 'error');
        }
    } catch (error) {
        showStatus('连接失败: ' + error.message, 'error');
    }
}

// 保存数据库配置
async function saveDbConfig() {
    const dbName = document.getElementById('dbName').value.trim();
    const testDbUrl = document.getElementById('testDbUrl').value.trim();
    const preDbUrl = document.getElementById('preDbUrl').value.trim();
    const buttonKeywords = document.getElementById('buttonKeywords').value.trim();
    
    try {
        await saveConfigToDB('dbName', dbName);
        await saveConfigToDB('testDbUrl', testDbUrl);
        await saveConfigToDB('preDbUrl', preDbUrl);
        await saveConfigToDB('buttonKeywords', buttonKeywords);
        
        showStatus('✅ 配置已保存！', 'success');
    } catch (error) {
        showStatus('保存失败', 'error');
    }
}

// 从数据库同步
async function syncFromDb() {
    try {
        const env = currentEnv;
        const dbUrl = await getConfigFromDB(env + 'DbUrl');
        
        if (!dbUrl) {
            showStatus('请先配置数据库 URL', 'error');
            return;
        }
        
        showStatus('正在同步...', 'loading');
        
        const response = await fetch(dbUrl);
        const data = await response.json();
        
        // 假设返回的是项目数组
        const projects = Array.isArray(data) ? data : data.projects || [];
        
        // 清空现有项目
        const existingProjects = await getAllProjectsFromDB(env + 'Projects');
        for (const p of existingProjects) {
            await deleteProjectFromDB(env + 'Projects', p.id);
        }
        
        // 添加新项目
        for (const p of projects) {
            await addProjectToDB(env + 'Projects', {
                name: p.name,
                url: p.url,
                keywords: p.keywords || 'bld,deploy,build',
                createdAt: new Date().toISOString()
            });
        }
        
        showStatus(`✅ 同步成功！共 ${projects.length} 个项目`, 'success');
        loadProjectList(env);
        
    } catch (error) {
        showStatus('同步失败: ' + error.message, 'error');
    }
}

// 显示状态
function showStatus(message, type) {
    const status = document.getElementById('status');
    status.textContent = message;
    status.className = `status ${type}`;
    
    if (type !== 'loading') {
        setTimeout(() => {
            status.style.display = 'none';
        }, 3000);
    }
}

// ========== 初始化 ==========

async function init() {
    try {
        // 打开数据库
        await openDB();
        
        // 加载配置
        const dbName = await getConfigFromDB('dbName');
        const testDbUrl = await getConfigFromDB('testDbUrl');
        const preDbUrl = await getConfigFromDB('preDbUrl');
        const buttonKeywords = await getConfigFromDB('buttonKeywords');
        
        if (dbName) document.getElementById('dbName').value = dbName;
        if (testDbUrl) document.getElementById('testDbUrl').value = testDbUrl;
        if (preDbUrl) document.getElementById('preDbUrl').value = preDbUrl;
        if (buttonKeywords) document.getElementById('buttonKeywords').value = buttonKeywords;
        
        // 加载项目列表
        await loadProjectList('test');
        await loadProjectList('pre');
        
    } catch (error) {
        console.error('初始化失败:', error);
        showStatus('初始化失败', 'error');
    }
}

init();
