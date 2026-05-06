// 游戏逻辑模块
import { BoardRender } from './render.js';
import { Ai } from './ai.js';
import { Storage } from './storage.js';

export class Game {
    constructor(difficulty = 2) {
        this.difficulty = difficulty;
        this.boardSize = 15;
        this.board = Array(this.boardSize).fill().map(() => Array(this.boardSize).fill(0)); // 0:空, 1:黑, 2:白
        this.currentPlayer = 1; // 1:玩家（黑棋先手）, 2:AI
        this.history = []; // 落子历史，用于悔棋
        this.gameState = 'playing'; // playing/win/lose/draw
        this.winLine = null; // 获胜的五子连线
        
        this.render = new BoardRender('board');
        this.ai = new Ai(difficulty);
        this.storage = new Storage();
        
        // 初始化
        this.render.drawBoard();
    }

    // 玩家落子
    placePiece(x, y) {
        if (this.gameState !== 'playing' || this.board[y][x] !== 0) {
            return false;
        }

        // 落子
        this.board[y][x] = this.currentPlayer;
        this.history.push({x, y, player: this.currentPlayer});
        this.render.drawPiece(x, y, this.currentPlayer);

        // 判断胜负
        if (this.checkWin(x, y, this.currentPlayer)) {
            this.gameState = this.currentPlayer === 1 ? 'win' : 'lose';
            this.render.highlightWinLine(this.winLine);
            this.storage.saveRecord(this.gameState === 'win', this.difficulty, this.history.length);
            return true;
        }

        // 判断平局
        if (this.history.length === this.boardSize * this.boardSize) {
            this.gameState = 'draw';
            return true;
        }

        // 切换到AI回合
        this.currentPlayer = 2;
        setTimeout(() => this.aiTurn(), 300); // 加延迟模拟AI思考
        return true;
    }

    // AI回合
    aiTurn() {
        if (this.gameState !== 'playing') return;
        
        const [x, y] = this.ai.getMove(this.board);
        if (x === -1 || y === -1) return; // 无合法落子
        
        this.board[y][x] = this.currentPlayer;
        this.history.push({x, y, player: this.currentPlayer});
        this.render.drawPiece(x, y, this.currentPlayer);

        // 判断胜负
        if (this.checkWin(x, y, this.currentPlayer)) {
            this.gameState = 'lose';
            this.render.highlightWinLine(this.winLine);
            this.storage.saveRecord(false, this.difficulty, this.history.length);
            return;
        }

        // 判断平局
        if (this.history.length === this.boardSize * this.boardSize) {
            this.gameState = 'draw';
            return;
        }

        // 切换回玩家回合
        this.currentPlayer = 1;
    }

    // 检查胜负
    checkWin(x, y, color) {
        const directions = [
            [1, 0],   // 水平
            [0, 1],   // 垂直
            [1, 1],   // 右下斜
            [1, -1]   // 右上斜
        ];

        for (const [dx, dy] of directions) {
            let count = 1;
            let line = [[x, y]];

            // 正向计数
            for (let i = 1; i < 5; i++) {
                const nx = x + dx * i;
                const ny = y + dy * i;
                if (nx >= 0 && nx < this.boardSize && ny >=0 && ny < this.boardSize && this.board[ny][nx] === color) {
                    count++;
                    line.push([nx, ny]);
                } else {
                    break;
                }
            }

            // 反向计数
            for (let i = 1; i < 5; i++) {
                const nx = x - dx * i;
                const ny = y - dy * i;
                if (nx >= 0 && nx < this.boardSize && ny >=0 && ny < this.boardSize && this.board[ny][nx] === color) {
                    count++;
                    line.unshift([nx, ny]);
                } else {
                    break;
                }
            }

            if (count >= 5) {
                this.winLine = line;
                return true;
            }
        }
        return false;
    }

    // 悔棋
    undo() {
        if (this.history.length < 2 || this.gameState !== 'playing') {
            return false;
        }

        // 撤销AI的一步
        const aiMove = this.history.pop();
        this.board[aiMove.y][aiMove.x] = 0;

        // 撤销玩家的一步
        const playerMove = this.history.pop();
        this.board[playerMove.y][playerMove.x] = 0;

        // 重绘棋盘
        this.render.clear();
        this.history.forEach(move => {
            this.render.drawPiece(move.x, move.y, move.player, false);
        });

        this.currentPlayer = 1;
        return true;
    }

    // 重新开始
    restart() {
        this.board = Array(this.boardSize).fill().map(() => Array(this.boardSize).fill(0));
        this.history = [];
        this.currentPlayer = 1;
        this.gameState = 'playing';
        this.winLine = null;
        this.render.clear();
    }

    // 获取游戏状态
    getGameState() {
        return {
            state: this.gameState,
            currentPlayer: this.currentPlayer,
            historyLength: this.history.length,
            winLine: this.winLine
        };
    }
}
