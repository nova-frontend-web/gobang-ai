// 本地存储模块
export class Storage {
    constructor() {
        this.STORAGE_KEY = 'gobang_ai_records';
        this.SETTINGS_KEY = 'gobang_ai_settings';
    }

    // 保存对战记录
    saveRecord(isWin, difficulty, steps) {
        const records = this.getRecords();
        const record = {
            id: Date.now(),
            isWin,
            difficulty,
            steps,
            timestamp: new Date().toISOString()
        };
        // 最多保存最近20条记录
        records.unshift(record);
        if (records.length > 20) {
            records.pop();
        }
        localStorage.setItem(this.STORAGE_KEY, JSON.stringify(records));
        return record;
    }

    // 获取所有对战记录
    getRecords() {
        const records = localStorage.getItem(this.STORAGE_KEY);
        return records ? JSON.parse(records) : [];
    }

    // 获取统计数据
    getStats() {
        const records = this.getRecords();
        const total = records.length;
        const wins = records.filter(r => r.isWin).length;
        const loses = total - wins;
        const winRate = total > 0 ? Math.round(wins / total * 100) : 0;
        
        // 按难度统计
        const difficultyStats = {
            1: { win: 0, total: 0 },
            2: { win: 0, total: 0 },
            3: { win: 0, total: 0 }
        };
        records.forEach(r => {
            if (difficultyStats[r.difficulty]) {
                difficultyStats[r.difficulty].total++;
                if (r.isWin) {
                    difficultyStats[r.difficulty].win++;
                }
            }
        });

        return {
            total,
            wins,
            loses,
            winRate,
            difficultyStats
        };
    }

    // 保存设置
    saveSettings(settings) {
        const currentSettings = this.getSettings();
        const newSettings = { ...currentSettings, ...settings };
        localStorage.setItem(this.SETTINGS_KEY, JSON.stringify(newSettings));
        return newSettings;
    }

    // 获取设置
    getSettings() {
        const settings = localStorage.getItem(this.SETTINGS_KEY);
        return settings ? JSON.parse(settings) : {
            difficulty: 2, // 默认中等难度
            soundEnabled: true,
            theme: 'light'
        };
    }

    // 清空所有记录
    clearRecords() {
        localStorage.removeItem(this.STORAGE_KEY);
    }

    // 清空所有数据
    clearAll() {
        localStorage.removeItem(this.STORAGE_KEY);
        localStorage.removeItem(this.SETTINGS_KEY);
    }

    // 导入数据
    importData(data) {
        if (data.records) {
            localStorage.setItem(this.STORAGE_KEY, JSON.stringify(data.records));
        }
        if (data.settings) {
            localStorage.setItem(this.SETTINGS_KEY, JSON.stringify(data.settings));
        }
        return true;
    }

    // 导出数据
    exportData() {
        return {
            records: this.getRecords(),
            settings: this.getSettings(),
            exportTime: new Date().toISOString(),
            version: '1.0.0'
        };
    }
}
