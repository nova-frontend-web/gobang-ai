// AI算法模块
const SCORE = {
    FIVE: 100000,    // 五子连珠
    LIVE_FOUR: 10000,// 活四
    DEAD_FOUR: 1000, // 冲四
    LIVE_THREE: 1000,// 活三
    DEAD_THREE: 100, // 冲三
    LIVE_TWO: 100,   // 活二
    DEAD_TWO: 10,    // 冲二
};

export class Ai {
    constructor(difficulty = 2) {
        this.difficulty = difficulty; // 1:简单, 2:中等, 3:困难
        this.boardSize = 15;
        this.playerColor = 1; // 玩家是黑棋
        this.aiColor = 2; // AI是白棋
    }

    // 获取AI落子坐标
    getMove(board) {
        this.board = board;
        
        switch(this.difficulty) {
            case 1: return this.getEasyMove();
            case 2: return this.getMediumMove();
            case 3: return this.getHardMove();
            default: return this.getMediumMove();
        }
    }

    // 简单难度：70%随机落子 + 30%拦截四子
    getEasyMove() {
        // 先检查有没有玩家即将连成五子的情况，有就拦截
        const blockMove = this.findBlockMove();
        if (blockMove && Math.random() < 0.3) {
            return blockMove;
        }
        
        // 随机落子，优先选靠近中间的位置
        const validMoves = this.getValidMoves(true);
        if (validMoves.length === 0) return [-1, -1];
        return validMoves[Math.floor(Math.random() * validMoves.length)];
    }

    // 中等难度：优先级：自己成五 > 拦截玩家成五 > 自己成活四/冲四 > 拦截玩家活四/冲四 > 自己活三 > 拦截活三 > 随机
    getMediumMove() {
        // 1. 自己能不能成五
        const winMove = this.findWinMove(this.aiColor);
        if (winMove) return winMove;

        // 2. 拦截玩家成五
        const blockWinMove = this.findWinMove(this.playerColor);
        if (blockWinMove) return blockWinMove;

        // 3. 自己成活四/冲四
        const liveFourMove = this.findPatternMove(this.aiColor, ['LIVE_FOUR', 'DEAD_FOUR']);
        if (liveFourMove) return liveFourMove;

        // 4. 拦截玩家活四/冲四
        const blockLiveFourMove = this.findPatternMove(this.playerColor, ['LIVE_FOUR', 'DEAD_FOUR']);
        if (blockLiveFourMove) return blockLiveFourMove;

        // 5. 自己成活三
        const liveThreeMove = this.findPatternMove(this.aiColor, ['LIVE_THREE']);
        if (liveThreeMove) return liveThreeMove;

        // 6. 拦截玩家活三
        const blockLiveThreeMove = this.findPatternMove(this.playerColor, ['LIVE_THREE']);
        if (blockLiveThreeMove) return blockLiveThreeMove;

        // 7. 随机选一个靠近已有棋子的位置
        const validMoves = this.getValidMoves();
        if (validMoves.length === 0) return [-1, -1];
        return validMoves[Math.floor(Math.random() * validMoves.length)];
    }

    // 困难难度：极小极大算法 + alpha-beta剪枝
    getHardMove() {
        // 第一步：棋盘为空时走天元
        if (this.getValidMoves(false).length === this.boardSize * this.boardSize) {
            return [7, 7];
        }

        let bestScore = -Infinity;
        let bestMove = [-1, -1];
        const validMoves = this.getValidMoves();
        
        for (const [x, y] of validMoves) {
            // 模拟落子
            this.board[y][x] = this.aiColor;
            const score = this.minimax(3, false, -Infinity, Infinity);
            // 撤销落子
            this.board[y][x] = 0;
            
            if (score > bestScore) {
                bestScore = score;
                bestMove = [x, y];
            }
        }
        
        return bestMove;
    }

    // 极小极大算法
    minimax(depth, isMaximizing, alpha, beta) {
        // 递归终止条件
        if (depth === 0) {
            return this.evaluateBoard();
        }

        // 检查是否有人获胜
        const aiWin = this.checkWin(this.aiColor);
        const playerWin = this.checkWin(this.playerColor);
        if (aiWin) return SCORE.FIVE * (depth + 1);
        if (playerWin) return -SCORE.FIVE * (depth + 1);
        if (this.getValidMoves().length === 0) return 0; // 平局

        if (isMaximizing) { // AI回合，最大化分数
            let maxScore = -Infinity;
            const validMoves = this.getValidMoves();
            for (const [x, y] of validMoves) {
                this.board[y][x] = this.aiColor;
                const score = this.minimax(depth - 1, false, alpha, beta);
                this.board[y][x] = 0;
                maxScore = Math.max(maxScore, score);
                alpha = Math.max(alpha, score);
                if (beta <= alpha) break; // alpha剪枝
            }
            return maxScore;
        } else { // 玩家回合，最小化分数
            let minScore = Infinity;
            const validMoves = this.getValidMoves();
            for (const [x, y] of validMoves) {
                this.board[y][x] = this.playerColor;
                const score = this.minimax(depth - 1, true, alpha, beta);
                this.board[y][x] = 0;
                minScore = Math.min(minScore, score);
                beta = Math.min(beta, score);
                if (beta <= alpha) break; // beta剪枝
            }
            return minScore;
        }
    }

    // 评估整个棋盘的分数
    evaluateBoard() {
        let score = 0;
        for (let y = 0; y < this.boardSize; y++) {
            for (let x = 0; x < this.boardSize; x++) {
                if (this.board[y][x] === this.aiColor) {
                    score += this.evaluatePoint(x, y, this.aiColor);
                } else if (this.board[y][x] === this.playerColor) {
                    score -= this.evaluatePoint(x, y, this.playerColor);
                }
            }
        }
        return score;
    }

    // 评估单个点的分数
    evaluatePoint(x, y, color) {
        const directions = [[1, 0], [0, 1], [1, 1], [1, -1]];
        let totalScore = 0;
        
        for (const [dx, dy] of directions) {
            const pattern = this.getPattern(x, y, dx, dy, color);
            totalScore += SCORE[pattern] || 0;
        }
        return totalScore;
    }

    // 获取棋子在某个方向的棋型
    getPattern(x, y, dx, dy, color) {
        let count = 1; // 当前棋子
        let leftBlock = false;
        let rightBlock = false;

        // 向正方向计数
        for (let i = 1; i < 5; i++) {
            const nx = x + dx * i;
            const ny = y + dy * i;
            if (nx < 0 || nx >= this.boardSize || ny < 0 || ny >= this.boardSize) {
                rightBlock = true;
                break;
            }
            if (this.board[ny][nx] === color) {
                count++;
            } else if (this.board[ny][nx] === 0) {
                break;
            } else {
                rightBlock = true;
                break;
            }
        }

        // 向反方向计数
        for (let i = 1; i < 5; i++) {
            const nx = x - dx * i;
            const ny = y - dy * i;
            if (nx < 0 || nx >= this.boardSize || ny < 0 || ny >= this.boardSize) {
                leftBlock = true;
                break;
            }
            if (this.board[ny][nx] === color) {
                count++;
            } else if (this.board[ny][nx] === 0) {
                break;
            } else {
                leftBlock = true;
                break;
            }
        }

        if (count >= 5) return 'FIVE';
        if (count === 4) {
            if (!leftBlock && !rightBlock) return 'LIVE_FOUR';
            return 'DEAD_FOUR';
        }
        if (count === 3) {
            if (!leftBlock && !rightBlock) return 'LIVE_THREE';
            return 'DEAD_THREE';
        }
        if (count === 2) {
            if (!leftBlock && !rightBlock) return 'LIVE_TWO';
            return 'DEAD_TWO';
        }
        return 'NONE';
    }

    // 寻找可以直接获胜的落子点
    findWinMove(color) {
        const validMoves = this.getValidMoves();
        for (const [x, y] of validMoves) {
            this.board[y][x] = color;
            if (this.checkWin(color)) {
                this.board[y][x] = 0;
                return [x, y];
            }
            this.board[y][x] = 0;
        }
        return null;
    }

    // 寻找需要拦截的落子点（玩家即将成五）
    findBlockMove() {
        return this.findWinMove(this.playerColor);
    }

    // 寻找符合指定棋型的落子点
    findPatternMove(color, patterns) {
        const validMoves = this.getValidMoves();
        for (const [x, y] of validMoves) {
            this.board[y][x] = color;
            for (const pattern of patterns) {
                if (this.hasPattern(x, y, color, pattern)) {
                    this.board[y][x] = 0;
                    return [x, y];
                }
            }
            this.board[y][x] = 0;
        }
        return null;
    }

    // 检查某个点落子后是否有指定棋型
    hasPattern(x, y, color, pattern) {
        const directions = [[1, 0], [0, 1], [1, 1], [1, -1]];
        for (const [dx, dy] of directions) {
            if (this.getPattern(x, y, dx, dy, color) === pattern) {
                return true;
            }
        }
        return false;
    }

    // 检查某颜色是否获胜
    checkWin(color) {
        for (let y = 0; y < this.boardSize; y++) {
            for (let x = 0; x < this.boardSize; x++) {
                if (this.board[y][x] === color) {
                    const directions = [[1, 0], [0, 1], [1, 1], [1, -1]];
                    for (const [dx, dy] of directions) {
                        let count = 1;
                        for (let i = 1; i < 5; i++) {
                            const nx = x + dx * i;
                            const ny = y + dy * i;
                            if (nx >= 0 && nx < this.boardSize && ny >=0 && ny < this.boardSize && this.board[ny][nx] === color) {
                                count++;
                            } else {
                                break;
                            }
                        }
                        if (count >= 5) return true;
                    }
                }
            }
        }
        return false;
    }

    // 获取所有合法落子点
    getValidMoves(onlyNearCenter = false) {
        const moves = [];
        const hasPiece = new Set();
        
        // 先收集所有已有棋子的位置
        for (let y = 0; y < this.boardSize; y++) {
            for (let x = 0; x < this.boardSize; x++) {
                if (this.board[y][x] !== 0) {
                    hasPiece.add(`${x},${y}`);
                }
            }
        }

        // 如果棋盘为空，返回天元
        if (hasPiece.size === 0) {
            return [[7, 7]];
        }

        // 收集所有空位置，优先选择靠近已有棋子的位置
        for (let y = 0; y < this.boardSize; y++) {
            for (let x = 0; x < this.boardSize; x++) {
                if (this.board[y][x] === 0) {
                    // 只返回距离已有棋子3格范围内的位置，减少搜索量
                    let near = false;
                    for (let dy = -2; dy <= 2; dy++) {
                        for (let dx = -2; dx <= 2; dx++) {
                            const nx = x + dx;
                            const ny = y + dy;
                            if (nx >=0 && nx < this.boardSize && ny >=0 && ny < this.boardSize && this.board[ny][nx] !== 0) {
                                near = true;
                                break;
                            }
                        }
                        if (near) break;
                    }
                    if (near || onlyNearCenter === false) {
                        moves.push([x, y]);
                    }
                }
            }
        }

        return moves;
    }
}
