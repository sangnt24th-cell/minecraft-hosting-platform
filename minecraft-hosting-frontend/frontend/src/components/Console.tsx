import { useEffect, useRef, useState } from 'react';
import { Terminal } from 'xterm';
import { FitAddon } from 'xterm-addon-fit';
import { SearchAddon } from 'xterm-addon-search';
import 'xterm/css/xterm.css';
import { execCommand } from '../api/servers';

interface Props {
  serverId: string;
  lines: string[];
  connected: boolean;
  canSendCommand: boolean;
}

export function Console({ serverId, lines, connected, canSendCommand }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const termRef = useRef<Terminal | null>(null);
  const fitAddonRef = useRef<FitAddon | null>(null);
  const searchAddonRef = useRef<SearchAddon | null>(null);
  const writtenCountRef = useRef(0);

  const [command, setCommand] = useState('');
  const [sending, setSending] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  // Khởi tạo terminal
  useEffect(() => {
    if (!containerRef.current) return;

    const term = new Terminal({
      convertEol: true,
      disableStdin: true,
      fontFamily: '"IBM Plex Mono", monospace',
      fontSize: 13,
      lineHeight: 1.4,
      cursorStyle: 'bar',
      theme: {
        background: '#0d100c',
        foreground: '#e8e6d9',
        cursor: '#6b9b37',
        selectionBackground: '#333d29',
      },
    });

    const fitAddon = new FitAddon();
    const searchAddon = new SearchAddon();

    term.loadAddon(fitAddon);
    term.loadAddon(searchAddon);

    term.open(containerRef.current);
    fitAddon.fit();

    termRef.current = term;
    fitAddonRef.current = fitAddon;
    searchAddonRef.current = searchAddon;
    writtenCountRef.current = 0;

    const handleResize = () => fitAddon.fit();
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      term.dispose();
      termRef.current = null;
    };
  }, [serverId]);

  // Hiển thị log từ WebSocket
  useEffect(() => {
    const term = termRef.current;
    if (!term) return;

    if (lines.length < writtenCountRef.current) {
      term.clear();
      writtenCountRef.current = 0;
    }

    const newLines = lines.slice(writtenCountRef.current);

    for (const line of newLines) {
      term.writeln(line);
    }

    writtenCountRef.current = lines.length;
  }, [lines]);

  // Gửi lệnh RCON và hiển thị kết quả trả về
  const handleSend = async () => {
    const trimmedCommand = command.trim();

    if (!trimmedCommand || sending || !canSendCommand) return;

    const term = termRef.current;
    if (!term) return;

    setSending(true);

    // Hiển thị lệnh người dùng vừa nhập
    term.writeln(`\x1b[32m> ${trimmedCommand}\x1b[0m`);

    try {
      const response = await execCommand(serverId, trimmedCommand);

      // Hiển thị kết quả RCON
      // axios có thể tự parse phản hồi dạng số/true thành non-string, nên ép về chuỗi cho an toàn
      const text = String(response ?? '').replace(/§./g, '');
      if (text.trim()) {
        term.writeln(text);
      } else {
        term.writeln('\x1b[90m(Server không trả về nội dung)\x1b[0m');
      }

      setCommand('');
    } catch (err: any) {
      const message =
        err?.response?.data?.message ??
        err?.message ??
        'Không thể gửi lệnh RCON';

      term.writeln(`\x1b[31mLỗi: ${message}\x1b[0m`);
    } finally {
      setSending(false);
      term.scrollToBottom();
    }
  };

  const handleSearchNext = () => {
    if (searchTerm) searchAddonRef.current?.findNext(searchTerm);
  };

  const handleSearchPrev = () => {
    if (searchTerm) searchAddonRef.current?.findPrevious(searchTerm);
  };

  return (
    <div className="flex flex-col h-full border border-line rounded bg-[#0d100c]">
      <div className="flex items-center justify-between px-4 py-2.5 border-b border-line">
        <span className="text-xs font-mono text-muted">console</span>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setSearchOpen((v) => !v)}
            className="text-xs font-mono text-muted hover:text-ink transition-colors"
          >
            🔍 tìm kiếm
          </button>

          <span className={`text-xs font-mono ${connected ? 'text-grass' : 'text-muted'}`}>
            {connected ? '● đã kết nối' : '○ mất kết nối'}
          </span>
        </div>
      </div>

      {searchOpen && (
        <div className="flex items-center gap-2 px-3 py-2 border-b border-line bg-panel">
          <input
            autoFocus
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.shiftKey ? handleSearchPrev() : handleSearchNext();
              }
              if (e.key === 'Escape') setSearchOpen(false);
            }}
            placeholder="Tìm trong log..."
            className="flex-1 bg-base border border-line rounded px-2.5 py-1 text-xs font-mono outline-none focus:border-grass"
          />

          <button onClick={handleSearchPrev}>↑</button>
          <button onClick={handleSearchNext}>↓</button>
        </div>
      )}

      <div className="flex-1 min-h-0 px-2 py-2">
        <div ref={containerRef} className="h-full w-full" />
      </div>

      <div className="flex items-center gap-2 px-3 py-2.5 border-t border-line">
        <span className="text-grass font-mono text-sm">&gt;</span>

        <input
          value={command}
          onChange={(e) => setCommand(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') handleSend();
          }}
          disabled={!canSendCommand || sending}
          placeholder={
            canSendCommand
              ? 'Nhập lệnh, ví dụ: say hello'
              : 'Server phải đang chạy để gửi lệnh'
          }
          className="flex-1 bg-transparent font-mono text-sm outline-none placeholder:text-muted disabled:opacity-40"
        />

        <button
          onClick={handleSend}
          disabled={!canSendCommand || sending || !command.trim()}
          className="px-3 py-1.5 rounded text-xs font-medium bg-grass text-white disabled:opacity-40"
        >
          {sending ? 'Đang gửi...' : 'Gửi'}
        </button>
      </div>
    </div>
  );
}
