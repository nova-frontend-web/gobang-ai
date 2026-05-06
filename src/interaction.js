// 交互控制模块
import { Game } from './game.js';
import { Storage } from './storage.js';

class Interaction {
    constructor() {
        this.storage = new Storage();
        this.selectedDifficulty = this.storage.getSettings().difficulty || 2;
        this.game = null;
        this.timer = null;
        this.timeElapsed = 0;

        this.initElements();
        this.bindEvents();
        this.updateStats();
        this.setActiveDifficulty(this.selectedDifficulty);
    }

    // 初始化DOM元素
    initElements() {
        // 页面
        this.homePage = document.getElementById('home-page');
        this.gamePage = document.getElementById('game-page');
        this.resultPage = document.getElementById('result-page');

        // 首页元素
        this.diffBtns = document.querySelectorAll('.diff-btn');
        this.startBtn = document.getElementById('start-btn');
        this.winCountEl = document.getElementById('win-count');
        this.loseCountEl = document.getElementById('lose-count');

        // 游戏页元素
        this.turnTipEl = document.getElementById('turn-tip');
        this.undoBtn = document.getElementById('undo-btn');
        this.restartBtn = document.getElementById('restart-btn');
        this.timeEl = document.getElementById('time');
        this.boardEl = document.getElementById('board');

        // 结算页元素
        this.resultTitleEl = document.getElementById('result-title');
        this.resultTimeEl = document.getElementById('result-time');
        this.resultStepsEl = document.getElementById('result-steps');
        this.resultDiffEl = document.getElementById('result-diff');
        this.playAgainBtn = document.getElementById('play-again-btn');
        this.backHomeBtn = document.getElementById('back-home-btn');
    }

    // 绑定事件
    bindEvents() {
        // 难度选择
        this.diffBtns.forEach(btn => {
            btn.addEventListener('click', (e) => {
                const diff = parseInt(e.target.dataset.diff);
                this.setActiveDifficulty(diff);
            });
        });

        // 开始游戏
        this.startBtn.addEventListener('click', () => {
            this.startGame();
        });

        // 悔棋
        this.undoBtn.addEventListener('click', () => {
            if (this.game && this.game.undo()) {
                this.turnTipEl.textContent = '⏳ 你的回合（黑棋）';
            }
        });

        // 重开
        this.restartBtn.addEventListener('click', () => {
            this.restartGame();
        });

        // 棋盘点击
        this.boardEl.addEventListener('click', (e) => {
            if (!this.game || this.game.getGameState().state !== 'playing' || this.game.currentPlayer !== 1) {
                return;
            }

            const [x, y] = this.game.render.screenToBoard(e.clientX, e.clientY);
            if (x !== undefined && y !== undefined) {
                const success = this.game.placePiece(x, y);
                if (success) {
                    this.turnTipEl.textContent = '🤖 AI正在思考...';
                    
                    // 检查游戏结束
                    setTimeout(() => this.checkGameEnd(), 500);
                }
            }
        });

        // 棋盘hover预览
        this.boardEl.addEventListener('mousemove', (e) => {
            if (!this.game || this.game.getGameState().state !== 'playing' || this.game.currentPlayer !== 1) {
                return;
            }

            const pos = this.game.render.screenToBoard(e.clientX, e.clientY);
            if (pos) {
                const [x, y] = pos;
                if (this.game.board[y][x] === 0) {
                    this.game.render.clear();
                    // 重绘已有棋子
                    this.game.history.forEach(move => {
                        this.game.render.drawPiece(move.x, move.y, move.player, false);
                    });
                    // 绘制预览
                    this.game.render.drawPreview(x, y, 1);
                }
            }
        });

        this.boardEl.addEventListener('mouseleave', () => {
            if (this.game) {
                this.game.render.clear();
                this.game.history.forEach(move => {
                    this.game.render.drawPiece(move.x, move.y, move.player, false);
                });
            }
        });

        // 结算页按钮
        this.playAgainBtn.addEventListener('click', () => {
            this.restartGame();
        });

        this.backHomeBtn.addEventListener('click', () => {
            this.showPage('home');
        });

        // 键盘快捷键
        document.addEventListener('keydown', (e) => {
            if (e.key === 'z' && (e.ctrlKey || e.metaKey)) {
                // Ctrl+Z 悔棋
                e.preventDefault();
                this.undoBtn.click();
            } else if (e.key === 'r' || e.key === 'R') {
                // R 重开
                e.preventDefault();
                this.restartBtn.click();
            }
        });

        // 窗口大小变化重绘棋盘
        window.addEventListener('resize', () => {
            if (this.game) {
                this.game.render.adaptToScreen();
                this.game.render.clear();
                this.game.history.forEach(move => {
                    this.game.render.drawPiece(move.x, move.y, move.player, false);
                });
                if (this.game.winLine) {
                    this.game.render.highlightWinLine(this.game.winLine);
                }
            }
        });
    }

    // 设置活跃难度
    setActiveDifficulty(diff) {
        this.selectedDifficulty = diff;
        this.diffBtns.forEach(btn => {
            btn.classList.toggle('active', parseInt(btn.dataset.diff) === diff);
        });
        // 保存设置
        this.storage.saveSettings({ difficulty: diff });
    }

    // 开始游戏
    startGame() {
        this.game = new Game(this.selectedDifficulty);
        this.timeElapsed = 0;
        this.showPage('game');
        this.turnTipEl.textContent = '⏳ 你的回合（黑棋）';
        this.startTimer();
    }

    // 重新开始游戏
    restartGame() {
        if (this.game) {
            this.game.restart();
            this.timeElapsed = 0;
            this.updateTime();
            this.turnTipEl.textContent = '⏳ 你的回合（黑棋）';
            this.startTimer();
        }
    }

    // 检查游戏是否结束
    checkGameEnd() {
        if (!this.game) return;
        const state = this.game.getGameState();
        
        if (state.state === 'playing') {
            this.turnTipEl.textContent = '⏳ 你的回合（黑棋）';
            return;
        }

        // 游戏结束
        this.stopTimer();
        this.updateStats();
        
        setTimeout(() => {
            this.showResult(state);
        }, 1000);
    }

    // 显示结算页
    showResult(state) {
        // 设置结果标题
        if (state.state === 'win') {
            this.resultTitleEl.textContent = '🎉 你赢了！';
            this.resultTitleEl.style.color = '#4caf50';
        } else if (state.state === 'lose') {
            this.resultTitleEl.textContent = '🤖 AI赢了！';
            this.resultTitleEl.style.color = '#f44336';
        } else {
            this.resultTitleEl.textContent = '🤝 平局！';
            this.resultTitleEl.style.color = '#ff9800';
        }

        // 设置结果信息
        this.resultTimeEl.textContent = this.formatTime(this.timeElapsed);
        this.resultStepsEl.textContent = state.historyLength;
        this.resultDiffEl.textContent = ['简单', '中等', '困难'][this.selectedDifficulty - 1];

        this.showPage('result');
    }

    // 切换页面
    showPage(pageName) {
        document.querySelectorAll('.page').forEach(page => {
            page.classList.remove('active');
        });
        if (pageName === 'home') {
            this.homePage.classList.add('active');
        } else if (pageName === 'game') {
            this.gamePage.classList.add('active');
        } else if (pageName === 'result') {
            this.resultPage.classList.add('active');
        }
    }

    // 计时器
    startTimer() {
        this.stopTimer();
        this.timer = setInterval(() => {
            this.timeElapsed++;
            this.updateTime();
        }, 1000);
    }

    stopTimer() {
        if (this.timer) {
            clearInterval(this.timer);
            this.timer = null;
        }
    }

    updateTime() {
        this.timeEl.textContent = this.formatTime(this.timeElapsed);
    }

    formatTime(seconds) {
        const m = Math.floor(seconds / 60).toString().padStart(2, '0');
        const s = (seconds % 60).toString().padStart(2, '0');
        return `${m}:${s}`;
    }

    // 更新统计数据
    updateStats() {
        const stats = this.storage.getStats();
        this.winCountEl.textContent = stats.wins;
        this.loseCountEl.textContent = stats.loses;
    }
}

// 初始化
document.addEventListener('DOMContentLoaded', () => {
    new Interaction();
});
