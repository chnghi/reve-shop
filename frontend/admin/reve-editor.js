/**
 * REVE Coffee & Tea - Rich Text Editor (FE-05B.5)
 * Bộ soạn thảo mô tả sản phẩm có định dạng, lấy cảm hứng từ giao diện soạn thảo Zalo.
 * Hỗ trợ định dạng văn bản, màu sắc, căn lề, danh sách, liên kết, đếm từ, toàn màn hình và lọc XSS.
 */

(function (window, document) {
    'use strict';

    class ReveRichEditor {
        constructor(options = {}) {
            this.container = typeof options.container === 'string'
                ? document.querySelector(options.container)
                : options.container;

            if (!this.container) {
                console.error('[ReveRichEditor] Container element not found:', options.container);
                return;
            }

            this.placeholder = options.placeholder || 'Nhập mô tả chi tiết...';
            this.minHeight = options.minHeight || '200px';
            this.maxHeight = options.maxHeight || '250px';
            this.onChange = options.onChange || null;
            this.syncTextareaId = options.syncTextareaId || null;
            this.readOnly = Boolean(options.readOnly);
            this.isFullscreen = false;

            this.render();
            this.bindEvents();
            if (this.readOnly) {
                this.setReadOnly(true);
            }

            if (options.initialContent) {
                this.setHtml(options.initialContent);
            }
        }

        render() {
            this.container.innerHTML = `
                <div class="reve-editor-wrapper" data-rte-role="wrapper">
                    <!-- Thanh công cụ (Sticky Toolbar) -->
                    <div class="reve-editor-toolbar" role="toolbar" aria-label="Thanh công cụ soạn thảo">
                        <!-- Nhóm 1: Hoàn tác / Làm lại -->
                        <div class="reve-editor-group">
                            <button type="button" class="reve-editor-btn" data-command="undo" title="Hoàn tác (Ctrl+Z)">
                                <i class="fa-solid fa-rotate-left"></i>
                            </button>
                            <button type="button" class="reve-editor-btn" data-command="redo" title="Làm lại (Ctrl+Y)">
                                <i class="fa-solid fa-rotate-right"></i>
                            </button>
                        </div>

                        <span class="reve-editor-divider"></span>

                        <!-- Nhóm 2: Định dạng đoạn văn & Tiêu đề -->
                        <div class="reve-editor-group">
                            <select class="reve-editor-select" data-rte-role="formatBlock" title="Định dạng đoạn văn / Tiêu đề">
                                <option value="p">Đoạn văn (Thường)</option>
                                <option value="h2">Tiêu đề lớn (H2)</option>
                                <option value="h3">Tiêu đề vừa (H3)</option>
                                <option value="blockquote">Trích dẫn</option>
                            </select>
                        </div>

                        <span class="reve-editor-divider"></span>

                        <!-- Nhóm 3: Kiểu chữ cơ bản -->
                        <div class="reve-editor-group">
                            <button type="button" class="reve-editor-btn" data-command="bold" title="In đậm (Ctrl+B)">
                                <i class="fa-solid fa-bold"></i>
                            </button>
                            <button type="button" class="reve-editor-btn" data-command="italic" title="In nghiêng (Ctrl+I)">
                                <i class="fa-solid fa-italic"></i>
                            </button>
                            <button type="button" class="reve-editor-btn" data-command="underline" title="Gạch chân (Ctrl+U)">
                                <i class="fa-solid fa-underline"></i>
                            </button>
                            <button type="button" class="reve-editor-btn" data-command="strikeThrough" title="Gạch ngang">
                                <i class="fa-solid fa-strikethrough"></i>
                            </button>
                        </div>

                        <span class="reve-editor-divider"></span>

                        <!-- Nhóm 4: Màu sắc & Highlight -->
                        <div class="reve-editor-group reve-editor-popover-wrap">
                            <button type="button" class="reve-editor-btn" data-rte-role="btnTextColor" title="Màu chữ">
                                <i class="fa-solid fa-font"></i>
                                <span class="reve-color-bar" data-rte-role="textColorIndicator" style="background-color: #2C1E16;"></span>
                            </button>
                            <div class="reve-editor-palette" data-rte-role="textColorPalette" style="display: none;">
                                <div class="palette-title">Màu chữ</div>
                                <div class="palette-swatches">
                                    <button type="button" class="color-swatch" data-color="#2C1E16" style="background:#2C1E16;" title="Đen cà phê"></button>
                                    <button type="button" class="color-swatch" data-color="#8C292E" style="background:#8C292E;" title="Đỏ mận REVE"></button>
                                    <button type="button" class="color-swatch" data-color="#5A3E2B" style="background:#5A3E2B;" title="Nâu trầm REVE"></button>
                                    <button type="button" class="color-swatch" data-color="#1E6B47" style="background:#1E6B47;" title="Xanh trà Matcha"></button>
                                    <button type="button" class="color-swatch" data-color="#C62828" style="background:#C62828;" title="Đỏ cảnh báo"></button>
                                    <button type="button" class="color-swatch" data-color="#D97706" style="background:#D97706;" title="Hổ phách"></button>
                                    <button type="button" class="color-swatch" data-color="#555555" style="background:#555555;" title="Xám trung tính"></button>
                                    <button type="button" class="color-swatch" data-color="#0277BD" style="background:#0277BD;" title="Xanh dương"></button>
                                </div>
                            </div>
                        </div>

                        <div class="reve-editor-group reve-editor-popover-wrap">
                            <button type="button" class="reve-editor-btn" data-rte-role="btnHighlight" title="Màu đánh dấu">
                                <i class="fa-solid fa-highlighter"></i>
                                <span class="reve-color-bar" data-rte-role="highlightColorIndicator" style="background-color: #FFF9C4;"></span>
                            </button>
                            <div class="reve-editor-palette" data-rte-role="highlightPalette" style="display: none;">
                                <div class="palette-title">Màu nền đánh dấu</div>
                                <div class="palette-swatches">
                                    <button type="button" class="color-swatch transparent-swatch" data-hilite="transparent" title="Không màu / Xóa nền">✕</button>
                                    <button type="button" class="color-swatch" data-hilite="#FFF9C4" style="background:#FFF9C4;" title="Vàng chanh"></button>
                                    <button type="button" class="color-swatch" data-hilite="#FBEBEB" style="background:#FBEBEB;" title="Hồng phấn REVE"></button>
                                    <button type="button" class="color-swatch" data-hilite="#E8F5E9" style="background:#E8F5E9;" title="Xanh búp trà"></button>
                                    <button type="button" class="color-swatch" data-hilite="#E1F5FE" style="background:#E1F5FE;" title="Xanh dương nhạt"></button>
                                    <button type="button" class="color-swatch" data-hilite="#F3E5F5" style="background:#F3E5F5;" title="Tím nhạt"></button>
                                    <button type="button" class="color-swatch" data-hilite="#EFEBE9" style="background:#EFEBE9;" title="Nâu cà phê nhạt"></button>
                                </div>
                            </div>
                        </div>

                        <span class="reve-editor-divider"></span>

                        <!-- Nhóm 5: Căn lề -->
                        <div class="reve-editor-group">
                            <button type="button" class="reve-editor-btn" data-command="justifyLeft" title="Căn trái">
                                <i class="fa-solid fa-align-left"></i>
                            </button>
                            <button type="button" class="reve-editor-btn" data-command="justifyCenter" title="Căn giữa">
                                <i class="fa-solid fa-align-center"></i>
                            </button>
                            <button type="button" class="reve-editor-btn" data-command="justifyRight" title="Căn phải">
                                <i class="fa-solid fa-align-right"></i>
                            </button>
                            <button type="button" class="reve-editor-btn" data-command="justifyFull" title="Căn đều hai bên">
                                <i class="fa-solid fa-align-justify"></i>
                            </button>
                        </div>

                        <span class="reve-editor-divider"></span>

                        <!-- Nhóm 6: Danh sách & Khối -->
                        <div class="reve-editor-group">
                            <button type="button" class="reve-editor-btn" data-command="insertUnorderedList" title="Danh sách dấu chấm">
                                <i class="fa-solid fa-list-ul"></i>
                            </button>
                            <button type="button" class="reve-editor-btn" data-command="insertOrderedList" title="Danh sách số thứ tự">
                                <i class="fa-solid fa-list-ol"></i>
                            </button>
                            <button type="button" class="reve-editor-btn" data-command="insertHorizontalRule" title="Đường phân cách ngang">
                                <i class="fa-solid fa-minus"></i>
                            </button>
                        </div>

                        <span class="reve-editor-divider"></span>

                        <!-- Nhóm 7: Liên kết & Tiện ích -->
                        <div class="reve-editor-group">
                            <button type="button" class="reve-editor-btn" data-rte-role="btnInsertLink" title="Chèn / Sửa liên kết">
                                <i class="fa-solid fa-link"></i>
                            </button>
                            <button type="button" class="reve-editor-btn" data-command="unlink" title="Xóa liên kết">
                                <i class="fa-solid fa-link-slash"></i>
                            </button>
                            <button type="button" class="reve-editor-btn" data-command="removeFormat" title="Xóa định dạng">
                                <i class="fa-solid fa-eraser"></i>
                            </button>
                        </div>

                        <!-- Khoảng giãn đẩy nút phóng to sang bên phải -->
                        <div class="reve-editor-spacer"></div>

                        <!-- Nhóm 8: Toàn màn hình -->
                        <div class="reve-editor-group">
                            <button type="button" class="reve-editor-btn" data-rte-role="btnToggleFullscreen" title="Mở rộng toàn màn hình">
                                <i class="fa-solid fa-expand" data-rte-role="iconFullscreen"></i>
                            </button>
                        </div>
                    </div>

                    <!-- Vùng soạn thảo chính (contenteditable) -->
                    <div class="reve-editor-body" style="min-height: ${this.minHeight}; max-height: ${this.maxHeight};">
                        <div class="reve-editor-content"
                             data-rte-role="content"
                             contenteditable="true"
                             spellcheck="false"
                             role="textbox"
                             aria-multiline="true"
                             data-placeholder="${this.placeholder}"></div>
                    </div>

                    <!-- Thanh chân trang bộ soạn thảo -->
                    <div class="reve-editor-footer">
                        <div class="editor-stats">
                            <span>Số từ: <strong data-rte-role="wordCount">0</strong></span>
                            <span class="stat-sep">•</span>
                            <span>Ký tự: <strong data-rte-role="charCount">0</strong></span>
                        </div>
                        <div class="editor-hints" data-rte-role="footerHint">
                            <i class="fa-regular fa-keyboard"></i> Phím tắt: Ctrl+B, Ctrl+I, Ctrl+U, Ctrl+Z
                        </div>
                    </div>

                    <!-- Dialog chèn liên kết -->
                    <div class="reve-link-dialog" data-rte-role="linkDialog" style="display: none;">
                        <div class="link-dialog-title">Chèn liên kết</div>
                        <div class="link-dialog-row">
                            <input type="url" class="link-input" data-rte-role="linkUrlInput" placeholder="https://example.com">
                        </div>
                        <div class="link-dialog-actions">
                            <button type="button" class="link-btn-cancel" data-rte-role="btnCancelLink">Hủy</button>
                            <button type="button" class="link-btn-apply" data-rte-role="btnApplyLink">Áp dụng</button>
                        </div>
                    </div>
                </div>
            `;

            const q = (role) => this.container.querySelector(`[data-rte-role="${role}"]`);
            this.wrapper = q('wrapper');
            this.contentEl = q('content');
            this.bodyEl = this.container.querySelector('.reve-editor-body');
            this.wordCountEl = q('wordCount');
            this.charCountEl = q('charCount');
            this.formatSelect = q('formatBlock');
            this.linkDialog = q('linkDialog');
            this.linkUrlInput = q('linkUrlInput');
            this.fullscreenBtn = q('btnToggleFullscreen');
            this.fullscreenIcon = q('iconFullscreen');
            this.footerHint = q('footerHint');
            this.textColorPalette = q('textColorPalette');
            this.highlightPalette = q('highlightPalette');
        }

        bindEvents() {
            // Lắng nghe các nút lệnh cơ bản
            this.container.querySelectorAll('.reve-editor-btn[data-command]').forEach(btn => {
                btn.addEventListener('click', (e) => {
                    e.preventDefault();
                    const command = btn.getAttribute('data-command');
                    this.executeCommand(command);
                });
            });

            // Lựa chọn định dạng Heading / Paragraph
            if (this.formatSelect) {
                this.formatSelect.addEventListener('change', () => {
                    const tag = this.formatSelect.value;
                    if (tag === 'p') {
                        document.execCommand('formatBlock', false, '<p>');
                    } else if (tag === 'h2' || tag === 'h3' || tag === 'blockquote') {
                        document.execCommand('formatBlock', false, `<${tag}>`);
                    }
                    this.contentEl.focus();
                    this.updateToolbarActiveState();
                    this.syncToTextarea();
                });
            }

            const q = (role) => this.container.querySelector(`[data-rte-role="${role}"]`);

            // Màu chữ popover
            const btnTextColor = q('btnTextColor');
            if (btnTextColor) {
                btnTextColor.addEventListener('click', (e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    if (this.readOnly) return;
                    this.highlightPalette.style.display = 'none';
                    const isVisible = this.textColorPalette.style.display === 'block';
                    this.textColorPalette.style.display = isVisible ? 'none' : 'block';
                });
            }

            this.textColorPalette.querySelectorAll('.color-swatch').forEach(swatch => {
                swatch.addEventListener('click', (e) => {
                    e.preventDefault();
                    if (this.readOnly) return;
                    const color = swatch.getAttribute('data-color');
                    document.execCommand('foreColor', false, color);
                    const indicator = q('textColorIndicator');
                    if (indicator) indicator.style.backgroundColor = color;
                    this.textColorPalette.style.display = 'none';
                    this.contentEl.focus();
                    this.updateToolbarActiveState();
                    this.syncToTextarea();
                });
            });

            // Màu đánh dấu highlight popover
            const btnHighlight = q('btnHighlight');
            if (btnHighlight) {
                btnHighlight.addEventListener('click', (e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    if (this.readOnly) return;
                    this.textColorPalette.style.display = 'none';
                    const isVisible = this.highlightPalette.style.display === 'block';
                    this.highlightPalette.style.display = isVisible ? 'none' : 'block';
                });
            }

            this.highlightPalette.querySelectorAll('.color-swatch').forEach(swatch => {
                swatch.addEventListener('click', (e) => {
                    e.preventDefault();
                    if (this.readOnly) return;
                    const color = swatch.getAttribute('data-hilite');
                    if (color === 'transparent') {
                        document.execCommand('hiliteColor', false, 'transparent');
                        document.execCommand('backColor', false, 'transparent');
                    } else {
                        if (!document.execCommand('hiliteColor', false, color)) {
                            document.execCommand('backColor', false, color);
                        }
                    }
                    const indicator = q('highlightColorIndicator');
                    if (indicator) indicator.style.backgroundColor = color === 'transparent' ? '#FFF9C4' : color;
                    this.highlightPalette.style.display = 'none';
                    this.contentEl.focus();
                    this.updateToolbarActiveState();
                    this.syncToTextarea();
                });
            });

            // Đóng popover màu khi click ra ngoài
            this._onDocClick = (e) => {
                if (!this.container.contains(e.target)) {
                    this.textColorPalette.style.display = 'none';
                    this.highlightPalette.style.display = 'none';
                    this.linkDialog.style.display = 'none';
                }
            };
            document.addEventListener('click', this._onDocClick);

            this._onDocKeydown = (e) => {
                if (e.key === 'Escape' && this.isFullscreen) {
                    e.stopPropagation();
                    this.toggleFullscreen(false);
                }
            };
            document.addEventListener('keydown', this._onDocKeydown);

            // Chèn liên kết
            const btnLink = q('btnInsertLink');
            if (btnLink) {
                btnLink.addEventListener('click', (e) => {
                    e.preventDefault();
                    if (this.readOnly) return;
                    this.openLinkDialog();
                });
            }

            const btnCancelLink = q('btnCancelLink');
            if (btnCancelLink) {
                btnCancelLink.addEventListener('click', () => {
                    this.linkDialog.style.display = 'none';
                    this.contentEl.focus();
                });
            }

            const btnApplyLink = q('btnApplyLink');
            if (btnApplyLink) {
                btnApplyLink.addEventListener('click', () => {
                    this.applyLink();
                });
            }

            if (this.linkUrlInput) {
                this.linkUrlInput.addEventListener('keydown', (e) => {
                    if (e.key === 'Enter') {
                        e.preventDefault();
                        this.applyLink();
                    } else if (e.key === 'Escape') {
                        this.linkDialog.style.display = 'none';
                        this.contentEl.focus();
                    }
                });
            }

            // Phóng to / Thu nhỏ toàn màn hình
            if (this.fullscreenBtn) {
                this.fullscreenBtn.addEventListener('click', (e) => {
                    e.preventDefault();
                    this.toggleFullscreen();
                });
            }

            // Sự kiện gõ / thay đổi nội dung (IME friendly)
            this.contentEl.addEventListener('input', () => {
                this.updateStats();
                this.syncToTextarea();
                if (typeof this.onChange === 'function') {
                    this.onChange(this.getHtml());
                }
            });

            // Lắng nghe phím tắt thông dụng (Ctrl+B, Ctrl+I, Ctrl+U, Ctrl+Z, Escape)
            this.contentEl.addEventListener('keydown', (e) => {
                if (e.key === 'Escape' && this.isFullscreen) {
                    this.toggleFullscreen(false);
                    return;
                }

                if (e.ctrlKey || e.metaKey) {
                    const key = e.key.toLowerCase();
                    if (key === 'b') {
                        e.preventDefault();
                        this.executeCommand('bold');
                    } else if (key === 'i') {
                        e.preventDefault();
                        this.executeCommand('italic');
                    } else if (key === 'u') {
                        e.preventDefault();
                        this.executeCommand('underline');
                    } else if (key === 'z') {
                        // Undo / Redo
                        if (e.shiftKey) {
                            e.preventDefault();
                            this.executeCommand('redo');
                        } else {
                            e.preventDefault();
                            this.executeCommand('undo');
                        }
                    } else if (key === 'y') {
                        e.preventDefault();
                        this.executeCommand('redo');
                    }
                }
            });

            // Cập nhật trạng thái active của các nút theo selection
            const updateSelectionState = () => {
                this.updateToolbarActiveState();
            };
            this.contentEl.addEventListener('keyup', updateSelectionState);
            this.contentEl.addEventListener('mouseup', updateSelectionState);
            document.addEventListener('selectionchange', () => {
                if (document.activeElement === this.contentEl) {
                    updateSelectionState();
                }
            });

            // Làm sạch khi dán văn bản từ Word hoặc trang web khác (Clean Paste)
            this.contentEl.addEventListener('paste', (e) => {
                e.preventDefault();
                const clipboardData = e.clipboardData || window.clipboardData;
                if (!clipboardData) return;

                const pastedHtml = clipboardData.getData('text/html');
                const pastedText = clipboardData.getData('text/plain');

                if (pastedHtml && typeof window.sanitizeProductHtml === 'function') {
                    // Dán HTML an toàn đã được lọc bỏ Office tags, script, iframe
                    const clean = window.sanitizeProductHtml(pastedHtml);
                    document.execCommand('insertHTML', false, clean);
                } else if (pastedText) {
                    // Dán text thuần, tự động chuyển dòng thành p/br
                    const textLines = pastedText.split('\n');
                    if (textLines.length > 1) {
                        const safeLines = textLines.map(l => (window.escapeHTML ? window.escapeHTML(l) : l)).join('<br>');
                        document.execCommand('insertHTML', false, safeLines);
                    } else {
                        document.execCommand('insertText', false, pastedText);
                    }
                }

                this.updateStats();
                this.syncToTextarea();
            });
        }

        executeCommand(command, value = null) {
            this.contentEl.focus();
            document.execCommand(command, false, value);
            this.updateToolbarActiveState();
            this.updateStats();
            this.syncToTextarea();
        }

        updateToolbarActiveState() {
            const commands = ['bold', 'italic', 'underline', 'strikeThrough', 'justifyLeft', 'justifyCenter', 'justifyRight', 'justifyFull', 'insertUnorderedList', 'insertOrderedList'];
            commands.forEach(cmd => {
                const btn = this.container.querySelector(`.reve-editor-btn[data-command="${cmd}"]`);
                if (btn) {
                    let isActive = false;
                    try {
                        isActive = document.queryCommandState(cmd);
                    } catch (e) {
                        isActive = false;
                    }
                    btn.classList.toggle('active', Boolean(isActive));
                }
            });

            // Cập nhật giá trị formatBlock select
            if (this.formatSelect) {
                try {
                    const blockValue = (document.queryCommandValue('formatBlock') || '').toLowerCase().replace(/[<>]/g, '');
                    if (['h2', 'h3', 'blockquote', 'p'].includes(blockValue)) {
                        this.formatSelect.value = blockValue;
                    } else {
                        this.formatSelect.value = 'p';
                    }
                } catch (e) {
                    // ignore
                }
            }
        }

        openLinkDialog() {
            const selection = window.getSelection();
            this.savedRange = (selection && selection.rangeCount > 0) ? selection.getRangeAt(0) : null;

            // Kiểm tra xem con trỏ có đang nằm trên thẻ <a> hay không
            let currentUrl = '';
            if (selection && selection.anchorNode) {
                const anchorEl = selection.anchorNode.nodeType === 1
                    ? selection.anchorNode.closest('a')
                    : selection.anchorNode.parentElement?.closest('a');
                if (anchorEl) {
                    currentUrl = anchorEl.getAttribute('href') || '';
                }
            }

            this.linkUrlInput.value = currentUrl;
            this.linkDialog.style.display = 'block';
            this.linkUrlInput.focus();
            this.linkUrlInput.select();
        }

        applyLink() {
            let url = (this.linkUrlInput.value || '').trim();
            this.linkDialog.style.display = 'none';

            if (!url) {
                document.execCommand('unlink', false, null);
                this.contentEl.focus();
                this.syncToTextarea();
                return;
            }

            // Đảm bảo có giao thức http:// hoặc https:// nếu người dùng quên gõ
            if (!url.startsWith('http://') && !url.startsWith('https://') && !url.startsWith('mailto:') && !url.startsWith('/') && !url.startsWith('#')) {
                url = 'https://' + url;
            }

            // Khôi phục selection range
            if (this.savedRange) {
                const sel = window.getSelection();
                sel.removeAllRanges();
                sel.addRange(this.savedRange);
            }

            this.contentEl.focus();
            document.execCommand('createLink', false, url);

            // Bổ sung target="_blank" và rel="noopener noreferrer" cho các link vừa tạo
            const links = this.contentEl.querySelectorAll(`a[href="${url}"]`);
            links.forEach(a => {
                a.setAttribute('target', '_blank');
                a.setAttribute('rel', 'noopener noreferrer');
                a.style.color = 'var(--color-primary, #8C292E)';
                a.style.textDecoration = 'underline';
            });

            this.syncToTextarea();
        }

        toggleFullscreen(forceState = null) {
            this.isFullscreen = forceState !== null ? forceState : !this.isFullscreen;

            if (this.isFullscreen) {
                this.wrapper.classList.add('reve-editor-fullscreen');
                this.fullscreenIcon.classList.remove('fa-expand');
                this.fullscreenIcon.classList.add('fa-compress');
                this.fullscreenBtn.title = 'Thu nhỏ trở lại (Esc)';
                this.footerHint.innerHTML = '<i class="fa-solid fa-circle-info"></i> Nhấn <strong>Esc</strong> hoặc nút Thu nhỏ để quay lại modal';
                document.body.style.overflow = 'hidden';
            } else {
                this.wrapper.classList.remove('reve-editor-fullscreen');
                this.fullscreenIcon.classList.remove('fa-compress');
                this.fullscreenIcon.classList.add('fa-expand');
                this.fullscreenBtn.title = 'Mở rộng toàn màn hình';
                this.footerHint.innerHTML = '<i class="fa-regular fa-keyboard"></i> Phím tắt: Ctrl+B, Ctrl+I, Ctrl+U, Ctrl+Z';
                document.body.style.overflow = '';
            }

            this.contentEl.focus();
        }

        updateStats() {
            const rawText = this.getText();
            const charCount = rawText.length;
            const words = rawText.split(/\s+/).filter(w => w.length > 0);
            const wordCount = words.length;

            if (this.wordCountEl) this.wordCountEl.textContent = wordCount;
            if (this.charCountEl) this.charCountEl.textContent = charCount;
        }

        syncToTextarea() {
            if (this.syncTextareaId) {
                const textarea = document.getElementById(this.syncTextareaId);
                if (textarea) {
                    textarea.value = this.getHtml();
                }
            }
        }

        setHtml(html) {
            if (!html) {
                this.contentEl.innerHTML = '';
            } else if (typeof window.isHtmlString === 'function' && !window.isHtmlString(html)) {
                // Tương thích ngược: chuyển đổi văn bản thuần cũ (có \n) sang các thẻ <p> và <br>
                if (typeof window.convertPlainTextToHtml === 'function') {
                    this.contentEl.innerHTML = window.convertPlainTextToHtml(html);
                } else {
                    const lines = String(html).split('\n').map(l => l.trim()).filter(Boolean);
                    this.contentEl.innerHTML = lines.map(l => `<p>${l}</p>`).join('');
                }
            } else if (typeof window.sanitizeProductHtml === 'function') {
                this.contentEl.innerHTML = window.sanitizeProductHtml(html);
            } else {
                this.contentEl.innerHTML = html;
            }

            this.updateStats();
            this.syncToTextarea();
        }

        getHtml() {
            let html = this.contentEl.innerHTML.trim();
            // Nếu chỉ có <br> hoặc rỗng thì trả về rỗng
            if (html === '<br>' || html === '<p><br></p>' || html === '<div><br></div>') {
                return '';
            }
            if (typeof window.sanitizeProductHtml === 'function') {
                return window.sanitizeProductHtml(html);
            }
            return html;
        }

        getText() {
            if (typeof window.stripHtml === 'function') {
                return window.stripHtml(this.contentEl.innerHTML);
            }
            return (this.contentEl.textContent || this.contentEl.innerText || '').trim();
        }

        isEmpty() {
            const text = this.getText();
            return text.length === 0;
        }

        clear() {
            this.setHtml('');
        }

        focus() {
            if (this.contentEl) this.contentEl.focus();
        }

        setReadOnly(flag) {
            this.readOnly = Boolean(flag);
            if (this.contentEl) {
                this.contentEl.setAttribute('contenteditable', this.readOnly ? 'false' : 'true');
            }
            if (this.wrapper) {
                this.wrapper.classList.toggle('reve-editor-readonly', this.readOnly);
            }
            if (this.formatSelect) this.formatSelect.disabled = this.readOnly;
            this.container.querySelectorAll('.reve-editor-btn').forEach(btn => {
                if (btn.getAttribute('data-rte-role') === 'btnToggleFullscreen') return;
                btn.disabled = this.readOnly;
            });
        }

        static toPlainText(html) {
            if (!html) return '';
            if (typeof window.stripHtml === 'function') {
                const normalized = String(html)
                    .replace(/<br\s*\/?>/gi, '\n')
                    .replace(/<\/(p|div|li|h2|h3|h4|blockquote)>/gi, '\n')
                    .replace(/<li[^>]*>/gi, '• ');
                return window.stripHtml(normalized).replace(/\n{3,}/g, '\n\n').trim();
            }
            return String(html).replace(/<[^>]*>/g, '').trim();
        }

        destroy() {
            if (this.isFullscreen) {
                this.toggleFullscreen(false);
            }
            if (this._onDocClick) document.removeEventListener('click', this._onDocClick);
            if (this._onDocKeydown) document.removeEventListener('keydown', this._onDocKeydown);
            this.container.innerHTML = '';
        }
    }

    // Xuất ra toàn cục
    window.ReveRichEditor = ReveRichEditor;

})(window, document);
