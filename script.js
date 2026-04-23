// Drawing App JavaScript
class DrawingApp {
    constructor() {
        this.canvas = document.getElementById('drawing-canvas');
        this.ctx = this.canvas.getContext('2d');
        this.isDrawing = false;
        this.currentTool = 'brush';
        this.brushSize = 5;
        this.brushOpacity = 1;
        this.brushHardness = 1;
        this.brushShape = 'round';
        this.brushColor = '#00ffff';
        this.bgColor = '#000000';
        this.fontSize = 24;
        this.gridEnabled = false;
        this.gridSize = 20;
        this.zoom = 1;
        this.panX = 0;
        this.panY = 0;
        this.history = [];
        this.historyIndex = -1;
        this.maxHistory = 50;
        this.textInput = null;

        this.initCanvas();
        this.setupEventListeners();
        this.saveState();
    }

    initCanvas() {
        this.resizeCanvas();
        window.addEventListener('resize', () => this.resizeCanvas());
        this.setBackgroundColor();
    }

    resizeCanvas() {
        const container = this.canvas.parentElement;
        this.canvas.width = container.clientWidth - 40;
        this.canvas.height = container.clientHeight - 40;
        this.setBackgroundColor();
        this.redrawCanvas();
    }

    setBackgroundColor() {
        this.ctx.fillStyle = this.bgColor;
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    }

    setupEventListeners() {
        // Mouse events
        this.canvas.addEventListener('mousedown', (e) => this.startDrawing(e));
        this.canvas.addEventListener('mousemove', (e) => this.draw(e));
        this.canvas.addEventListener('mouseup', () => this.stopDrawing());
        this.canvas.addEventListener('mouseout', () => this.stopDrawing());

        // Touch events
        this.canvas.addEventListener('touchstart', (e) => {
            e.preventDefault();
            this.startDrawing(e.touches[0]);
        });
        this.canvas.addEventListener('touchmove', (e) => {
            e.preventDefault();
            this.draw(e.touches[0]);
        });
        this.canvas.addEventListener('touchend', () => this.stopDrawing());

        // Keyboard shortcuts
        document.addEventListener('keydown', (e) => this.handleKeyDown(e));

        // Tool selection
        document.querySelectorAll('.tool-btn').forEach(btn => {
            btn.addEventListener('click', () => this.selectTool(btn));
        });

        // Settings
        document.getElementById('brush-size').addEventListener('input', (e) => {
            this.brushSize = e.target.value;
            document.getElementById('size-value').textContent = this.brushSize;
        });

        document.getElementById('brush-opacity').addEventListener('input', (e) => {
            this.brushOpacity = e.target.value;
            document.getElementById('opacity-value').textContent = this.brushOpacity;
        });

        document.getElementById('brush-hardness').addEventListener('input', (e) => {
            this.brushHardness = e.target.value;
            document.getElementById('hardness-value').textContent = this.brushHardness;
        });

        document.getElementById('brush-shape').addEventListener('change', (e) => {
            this.brushShape = e.target.value;
        });

        document.getElementById('font-size').addEventListener('input', (e) => {
            this.fontSize = e.target.value;
            document.getElementById('font-value').textContent = this.fontSize;
        });

        document.getElementById('color-picker').addEventListener('input', (e) => {
            this.brushColor = e.target.value;
        });

        document.getElementById('bg-color-picker').addEventListener('input', (e) => {
            this.bgColor = e.target.value;
            this.setBackgroundColor();
            this.redrawCanvas();
        });

        // Color palette
        document.querySelectorAll('.color-swatch').forEach(swatch => {
            swatch.addEventListener('click', () => {
                this.brushColor = swatch.dataset.color;
                document.getElementById('color-picker').value = this.brushColor;
            });
        });

        // Actions
        document.getElementById('clear-canvas').addEventListener('click', () => this.clearCanvas());
        document.getElementById('undo-btn').addEventListener('click', () => this.undo());
        document.getElementById('redo-btn').addEventListener('click', () => this.redo());
        document.getElementById('zoom-in').addEventListener('click', () => this.zoomIn());
        document.getElementById('zoom-out').addEventListener('click', () => this.zoomOut());
        document.getElementById('reset-zoom').addEventListener('click', () => this.resetZoom());
        document.getElementById('save-btn').addEventListener('click', () => this.saveImage());
        document.getElementById('save-svg').addEventListener('click', () => this.saveSVG());
        document.getElementById('grid-toggle').addEventListener('click', () => this.toggleGrid());
    }

    selectTool(button) {
        document.querySelectorAll('.tool-btn').forEach(btn => btn.classList.remove('active'));
        button.classList.add('active');
        this.currentTool = button.dataset.tool;
        this.updateCursor();
    }

    updateCursor() {
        const cursors = {
            brush: 'brush-cursor',
            eraser: 'eraser-cursor',
            fill: 'url("data:image/svg+xml,<svg xmlns=\'http://www.w3.org/2000/svg\' width=\'24\' height=\'24\' viewBox=\'0 0 24 24\'><path d=\'M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z\' fill=\'cyan\'/></svg>") 12 12, crosshair',
            eyedropper: 'url("data:image/svg+xml,<svg xmlns=\'http://www.w3.org/2000/svg\' width=\'24\' height=\'24\' viewBox=\'0 0 24 24\'><path d=\'M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z\' fill=\'cyan\'/></svg>") 12 12, crosshair',
            text: 'text',
            rectangle: 'shape-cursor',
            circle: 'shape-cursor',
            line: 'shape-cursor'
        };
        this.canvas.className = cursors[this.currentTool] || 'crosshair';
    }

    getMousePos(e) {
        const rect = this.canvas.getBoundingClientRect();
        return {
            x: (e.clientX - rect.left) * (this.canvas.width / rect.width),
            y: (e.clientY - rect.top) * (this.canvas.height / rect.height)
        };
    }

    startDrawing(e) {
        this.isDrawing = true;
        const pos = this.getMousePos(e);
        this.lastPos = pos;

        if (this.currentTool === 'brush' || this.currentTool === 'eraser') {
            this.ctx.beginPath();
            this.ctx.moveTo(pos.x, pos.y);
        } else if (this.currentTool === 'fill') {
            this.floodFill(pos);
            this.isDrawing = false;
            return;
        } else if (this.currentTool === 'eyedropper') {
            this.pickColor(pos);
            this.isDrawing = false;
            return;
        } else if (this.currentTool === 'text') {
            this.addText(pos);
            this.isDrawing = false;
            return;
        } else if (['rectangle', 'circle', 'line'].includes(this.currentTool)) {
            this.startPos = pos;
        }
    }

    draw(e) {
        if (!this.isDrawing) return;

        const pos = this.getMousePos(e);

        if (this.currentTool === 'brush') {
            this.drawBrush(pos);
        } else if (this.currentTool === 'eraser') {
            this.drawEraser(pos);
        } else if (this.currentTool === 'fill') {
            // Fill is handled on click, not drag
        } else if (this.currentTool === 'eyedropper') {
            // Eyedropper is handled on click
        } else if (this.currentTool === 'text') {
            // Text is handled on click
        } else if (['rectangle', 'circle', 'line'].includes(this.currentTool)) {
            this.redrawCanvas();
            this.drawShape(pos);
        }

        this.lastPos = pos;
    }

    stopDrawing() {
        if (!this.isDrawing) return;
        this.isDrawing = false;

        // Save state after drawing action
        this.saveState();

        this.ctx.beginPath();
    }

    drawBrush(pos) {
        this.ctx.globalCompositeOperation = 'source-over';
        this.ctx.strokeStyle = this.brushColor;
        this.ctx.lineWidth = this.brushSize;
        this.ctx.lineCap = this.brushShape === 'square' ? 'square' : 'round';
        this.ctx.lineJoin = this.brushShape === 'square' ? 'miter' : 'round';
        this.ctx.globalAlpha = this.brushOpacity;

        if (this.brushShape === 'calligraphy') {
            // Calligraphy brush - varies width based on direction
            const dx = pos.x - this.lastPos.x;
            const dy = pos.y - this.lastPos.y;
            const angle = Math.atan2(dy, dx);
            const speed = Math.sqrt(dx * dx + dy * dy);
            const width = this.brushSize * (0.5 + Math.abs(Math.sin(angle)) * 0.5);
            
            this.ctx.lineWidth = width;
            this.ctx.lineTo(pos.x, pos.y);
            this.ctx.stroke();
            this.ctx.beginPath();
            this.ctx.moveTo(pos.x, pos.y);
        } else {
            this.ctx.lineTo(pos.x, pos.y);
            this.ctx.stroke();
            this.ctx.beginPath();
            this.ctx.moveTo(pos.x, pos.y);
        }
    }

    drawEraser(pos) {
        this.ctx.globalCompositeOperation = 'destination-out';
        this.ctx.lineWidth = this.brushSize;
        this.ctx.lineCap = 'round';
        this.ctx.lineJoin = 'round';
        this.ctx.globalAlpha = 1;

        this.ctx.lineTo(pos.x, pos.y);
        this.ctx.stroke();
        this.ctx.beginPath();
        this.ctx.moveTo(pos.x, pos.y);
    }

    drawShape(pos) {
        this.ctx.globalCompositeOperation = 'source-over';
        this.ctx.strokeStyle = this.brushColor;
        this.ctx.lineWidth = this.brushSize;
        this.ctx.globalAlpha = this.brushOpacity;

        const startX = this.startPos.x;
        const startY = this.startPos.y;
        const width = pos.x - startX;
        const height = pos.y - startY;

        if (this.currentTool === 'rectangle') {
            this.ctx.strokeRect(startX, startY, width, height);
        } else if (this.currentTool === 'circle') {
            const radius = Math.sqrt(width * width + height * height) / 2;
            this.ctx.beginPath();
            this.ctx.arc(startX + width / 2, startY + height / 2, radius, 0, 2 * Math.PI);
            this.ctx.stroke();
        } else if (this.currentTool === 'line') {
            this.ctx.beginPath();
            this.ctx.moveTo(startX, startY);
            this.ctx.lineTo(pos.x, pos.y);
            this.ctx.stroke();
        }
    }

    clearCanvas() {
        this.setBackgroundColor();
        this.saveState();
    }

    saveState() {
        // Remove future history if we're not at the end
        this.history = this.history.slice(0, this.historyIndex + 1);

        // Add current state
        const imageData = this.ctx.getImageData(0, 0, this.canvas.width, this.canvas.height);
        this.history.push(imageData);
        this.historyIndex++;

        // Limit history size
        if (this.history.length > this.maxHistory) {
            this.history.shift();
            this.historyIndex--;
        }
    }

    undo() {
        if (this.historyIndex > 0) {
            this.historyIndex--;
            this.restoreState();
        }
    }

    redo() {
        if (this.historyIndex < this.history.length - 1) {
            this.historyIndex++;
            this.restoreState();
        }
    }

    restoreState() {
        if (this.history[this.historyIndex]) {
            this.ctx.putImageData(this.history[this.historyIndex], 0, 0);
        }
    }

    redrawCanvas() {
        if (this.history[this.historyIndex]) {
            this.ctx.putImageData(this.history[this.historyIndex], 0, 0);
        } else {
            this.setBackgroundColor();
        }

        if (this.gridEnabled) {
            this.drawGrid();
        }
    }

    saveImage() {
        const link = document.createElement('a');
        link.download = 'drawing.png';
        link.href = this.canvas.toDataURL();
        link.click();
    }

    toggleGrid() {
        this.gridEnabled = !this.gridEnabled;
        this.redrawCanvas();
    }

    drawGrid() {
        this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
        this.ctx.lineWidth = 1;

        for (let x = 0; x <= this.canvas.width; x += this.gridSize) {
            this.ctx.beginPath();
            this.ctx.moveTo(x, 0);
            this.ctx.lineTo(x, this.canvas.height);
            this.ctx.stroke();
        }

        for (let y = 0; y <= this.canvas.height; y += this.gridSize) {
            this.ctx.beginPath();
            this.ctx.moveTo(0, y);
            this.ctx.lineTo(this.canvas.width, y);
            this.ctx.stroke();
        }
    }

    floodFill(startPos) {
        const imageData = this.ctx.getImageData(0, 0, this.canvas.width, this.canvas.height);
        const data = imageData.data;
        const startX = Math.floor(startPos.x);
        const startY = Math.floor(startPos.y);
        const startIndex = (startY * this.canvas.width + startX) * 4;
        
        const startR = data[startIndex];
        const startG = data[startIndex + 1];
        const startB = data[startIndex + 2];
        const startA = data[startIndex + 3];
        
        const fillR = parseInt(this.brushColor.slice(1, 3), 16);
        const fillG = parseInt(this.brushColor.slice(3, 5), 16);
        const fillB = parseInt(this.brushColor.slice(5, 7), 16);
        const fillA = Math.floor(this.brushOpacity * 255);
        
        if (startR === fillR && startG === fillG && startB === fillB && startA === fillA) return;
        
        const stack = [[startX, startY]];
        const visited = new Set();
        
        while (stack.length > 0) {
            const [x, y] = stack.pop();
            const key = `${x},${y}`;
            if (visited.has(key)) continue;
            visited.add(key);
            
            const index = (y * this.canvas.width + x) * 4;
            if (x < 0 || x >= this.canvas.width || y < 0 || y >= this.canvas.height) continue;
            if (data[index] !== startR || data[index + 1] !== startG || 
                data[index + 2] !== startB || data[index + 3] !== startA) continue;
            
            data[index] = fillR;
            data[index + 1] = fillG;
            data[index + 2] = fillB;
            data[index + 3] = fillA;
            
            stack.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
        }
        
        this.ctx.putImageData(imageData, 0, 0);
        this.saveState();
    }

    pickColor(pos) {
        const imageData = this.ctx.getImageData(pos.x, pos.y, 1, 1);
        const [r, g, b] = imageData.data;
        this.brushColor = `rgb(${r}, ${g}, ${b})`;
        document.getElementById('color-picker').value = this.rgbToHex(r, g, b);
    }

    rgbToHex(r, g, b) {
        return "#" + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
    }

    addText(pos) {
        if (this.textInput) {
            this.textInput.remove();
        }
        
        this.textInput = document.createElement('input');
        this.textInput.type = 'text';
        this.textInput.style.position = 'absolute';
        this.textInput.style.left = `${pos.x + this.canvas.offsetLeft}px`;
        this.textInput.style.top = `${pos.y + this.canvas.offsetTop}px`;
        this.textInput.style.fontSize = `${this.fontSize}px`;
        this.textInput.style.color = this.brushColor;
        this.textInput.style.background = 'rgba(0, 0, 0, 0.7)';
        this.textInput.style.border = `2px solid ${this.brushColor}`;
        this.textInput.style.borderRadius = '4px';
        this.textInput.style.padding = '4px';
        this.textInput.style.zIndex = '1000';
        
        document.body.appendChild(this.textInput);
        this.textInput.focus();
        
        const finalizeText = () => {
            if (this.textInput.value.trim()) {
                this.ctx.font = `${this.fontSize}px Arial`;
                this.ctx.fillStyle = this.brushColor;
                this.ctx.globalAlpha = this.brushOpacity;
                this.ctx.fillText(this.textInput.value, pos.x, pos.y + this.fontSize / 2);
                this.saveState();
            }
            this.textInput.remove();
            this.textInput = null;
        };
        
        this.textInput.addEventListener('blur', finalizeText);
        this.textInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                finalizeText();
            } else if (e.key === 'Escape') {
                this.textInput.remove();
                this.textInput = null;
            }
        });
    }

    zoomIn() {
        this.zoom *= 1.2;
        this.applyZoom();
    }

    zoomOut() {
        this.zoom /= 1.2;
        this.applyZoom();
    }

    resetZoom() {
        this.zoom = 1;
        this.panX = 0;
        this.panY = 0;
        this.applyZoom();
    }

    applyZoom() {
        this.canvas.style.transform = `scale(${this.zoom}) translate(${this.panX}px, ${this.panY}px)`;
    }

    handleKeyDown(e) {
        if (e.target.tagName === 'INPUT') return; // Don't interfere with text input
        
        switch(e.key.toLowerCase()) {
            case 'b':
                this.selectTool(document.getElementById('brush-tool'));
                break;
            case 'e':
                this.selectTool(document.getElementById('eraser-tool'));
                break;
            case 'f':
                this.selectTool(document.getElementById('fill-tool'));
                break;
            case 'i':
                this.selectTool(document.getElementById('eyedropper-tool'));
                break;
            case 't':
                this.selectTool(document.getElementById('text-tool'));
                break;
            case 'r':
                this.selectTool(document.getElementById('rectangle-tool'));
                break;
            case 'c':
                this.selectTool(document.getElementById('circle-tool'));
                break;
            case 'l':
                this.selectTool(document.getElementById('line-tool'));
                break;
            case 'z':
                if (e.ctrlKey || e.metaKey) {
                    e.preventDefault();
                    if (e.shiftKey) {
                        this.redo();
                    } else {
                        this.undo();
                    }
                }
                break;
            case 'y':
                if (e.ctrlKey || e.metaKey) {
                    e.preventDefault();
                    this.redo();
                }
                break;
            case 's':
                if (e.ctrlKey || e.metaKey) {
                    e.preventDefault();
                    this.saveImage();
                }
                break;
            case 'g':
                this.toggleGrid();
                break;
            case '+':
            case '=':
                this.zoomIn();
                break;
            case '-':
                this.zoomOut();
                break;
            case '0':
                this.resetZoom();
                break;
        }
    }
}
document.addEventListener('DOMContentLoaded', () => {
    new DrawingApp();
});