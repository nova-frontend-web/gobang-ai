// 棋盘渲染模块
export class BoardRender {
    constructor(canvasId) {
        this.canvas = document.getElementById(canvasId);
        this.ctx = this.canvas.getContext('2d');
        this.gridSize = 28; // 格子大小
        this.boardSize = 15; // 15x15棋盘
        this.pieceRadius = 12; // 棋子半径
        
        // 自适应调整
        this.adaptToScreen();
    }

    // 适配屏幕大小
    adaptToScreen() {
        const maxWidth = Math.min(window.innerWidth - 60, 420);
        this.gridSize = Math.floor(maxWidth / this.boardSize);
        this.canvas.width = this.gridSize * this.boardSize;
        this.canvas.height = this.gridSize * this.boardSize;
        this.pieceRadius = this.gridSize * 0.4;
    }

    // 绘制棋盘
    drawBoard() {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        
        // 绘制网格
        this.ctx.strokeStyle = '#8b4513';
        this.ctx.lineWidth = 1;
        
        for (let i = 0; i <= this.boardSize; i++) {
            // 横线
            this.ctx.beginPath();
            this.ctx.moveTo(i * this.gridSize, 0);
            this.ctx.lineTo(i * this.gridSize, this.canvas.height);
            this.ctx.stroke();
            
            // 竖线
            this.ctx.beginPath();
            this.ctx.moveTo(0, i * this.gridSize);
            this.ctx.lineTo(this.canvas.width, i * this.gridSize);
            this.ctx.stroke();
        }

        // 绘制天元和星位（标准五子棋标记点）
        const starPoints = [
            [3, 3], [3, 11], [7, 7], [11, 3], [11, 11]
        ];
        this.ctx.fillStyle = '#8b4513';
        starPoints.forEach(([x, y]) => {
            this.ctx.beginPath();
            this.ctx.arc(x * this.gridSize, y * this.gridSize, 3, 0, Math.PI * 2);
            this.ctx.fill();
        });
    }

    // 绘制棋子
    drawPiece(x, y, color, animate = true) {
        const centerX = x * this.gridSize;
        const centerY = y * this.gridSize;
        
        if (animate) {
            // 落子动画
            let radius = 0;
            const maxRadius = this.pieceRadius;
            const animation = () => {
                radius += 2;
                if (radius > maxRadius) radius = maxRadius;
                
                this._drawPieceCircle(centerX, centerY, radius, color);
                
                if (radius < maxRadius) {
                    requestAnimationFrame(animation);
                }
            };
            animation();
        } else {
            this._drawPieceCircle(centerX, centerY, this.pieceRadius, color);
        }
    }

    // 内部绘制棋子圆
    _drawPieceCircle(x, y, radius, color) {
        // 阴影效果
        this.ctx.shadowColor = 'rgba(0,0,0,0.3)';
        this.ctx.shadowBlur = 5;
        this.ctx.shadowOffsetX = 2;
        this.ctx.shadowOffsetY = 2;
        
        this.ctx.beginPath();
        this.ctx.arc(x, y, radius, 0, Math.PI * 2);
        
        if (color === 1) { // 黑棋
            const gradient = this.ctx.createRadialGradient(x - 3, y - 3, 0, x, y, radius);
            gradient.addColorStop(0, '#555');
            gradient.addColorStop(1, '#000');
            this.ctx.fillStyle = gradient;
        } else { // 白棋
            const gradient = this.ctx.createRadialGradient(x - 3, y - 3, 0, x, y, radius);
            gradient.addColorStop(0, '#fff');
            gradient.addColorStop(1, '#ddd');
            this.ctx.fillStyle = gradient;
        }
        
        this.ctx.fill();
        this.ctx.strokeStyle = color === 1 ? '#000' : '#ccc';
        this.ctx.lineWidth = 1;
        this.ctx.stroke();
        
        // 清除阴影
        this.ctx.shadowColor = 'transparent';
        this.ctx.shadowBlur = 0;
        this.ctx.shadowOffsetX = 0;
        this.ctx.shadowOffsetY = 0;
    }

    // 高亮获胜连线
    highlightWinLine(points) {
        this.ctx.strokeStyle = '#ff4444';
        this.ctx.lineWidth = 3;
        this.ctx.beginPath();
        points.forEach(([x, y], index) => {
            const cx = x * this.gridSize;
            const cy = y * this.gridSize;
            if (index === 0) {
                this.ctx.moveTo(cx, cy);
            } else {
                this.ctx.lineTo(cx, cy);
            }
        });
        this.ctx.stroke();
        
        // 闪烁动画
        let visible = true;
        let count = 0;
        const blink = () => {
            this.ctx.globalAlpha = visible ? 1 : 0.3;
            this.ctx.stroke();
            visible = !visible;
            count++;
            if (count < 6) {
                setTimeout(blink, 300);
            } else {
                this.ctx.globalAlpha = 1;
            }
        };
        blink();
    }

    // 绘制落点预览
    drawPreview(x, y, color) {
        const centerX = x * this.gridSize;
        const centerY = y * this.gridSize;
        this.ctx.globalAlpha = 0.5;
        this._drawPieceCircle(centerX, centerY, this.pieceRadius, color);
        this.ctx.globalAlpha = 1;
    }

    // 清空棋盘
    clear() {
        this.drawBoard();
    }

    // 坐标转换：屏幕坐标转棋盘坐标
    screenToBoard(screenX, screenY) {
        const rect = this.canvas.getBoundingClientRect();
        const x = Math.round((screenX - rect.left) / this.gridSize);
        const y = Math.round((screenY - rect.top) / this.gridSize);
        
        // 边界检查
        if (x < 0 || x >= this.boardSize || y < 0 || y >= this.boardSize) {
            return null;
        }
        return [x, y];
    }
}
