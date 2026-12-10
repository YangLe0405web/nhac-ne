import { useEffect, useState, type FormEvent } from 'react';
import { CheckCircle2, Mail } from 'lucide-react';

interface LoginScreenProps {
  onGoogleLogin: () => Promise<void>;
  onEmailLogin: (email: string) => Promise<void>;
  onContinueAsGuest: () => void;
  initialError?: string | null;
}

export function LoginScreen({
  onGoogleLogin,
  onEmailLogin,
  onContinueAsGuest,
  initialError = null,
}: LoginScreenProps) {
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [emailSent, setEmailSent] = useState(false);
  const [error, setError] = useState<string | null>(initialError);

  useEffect(() => {
    if (initialError) {
      setError(initialError);
      setSubmitting(false);
    }
  }, [initialError]);

  // Mở lại nút nếu người dùng quay lại từ trang Google mà không hoàn tất
  useEffect(() => {
    const resetSubmitting = () => setSubmitting(false);
    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        setSubmitting(false);
      }
    };
    window.addEventListener('pageshow', resetSubmitting);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('pageshow', resetSubmitting);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  const handleGoogle = async () => {
    setError(null);
    setSubmitting(true);
    try {
      await onGoogleLogin();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Không thể đăng nhập bằng Google.'
      );
      setSubmitting(false);
    }
  };

  const handleMagicLink = async (e: FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setError(null);
    setSubmitting(true);
    try {
      await onEmailLogin(email);
      setEmailSent(true);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Không thể gửi link đăng nhập.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-dvh bg-[#F6F5FB] dark:bg-[#121119] text-[#1C1B29] dark:text-[#F2F1F8] flex flex-col items-center justify-center px-5 py-10 safe-top safe-bottom">
      <div className="w-full max-w-[390px] flex flex-col items-center">
        {/* Logo Nhắc Nè: chuông nhỏ + dấu tick */}
        <div className="flex h-[76px] w-[76px] items-center justify-center rounded-[24px] bg-[#5B4FE0] dark:bg-[#6A5CF5] shadow-[0_12px_30px_rgba(91,79,224,0.32)]">
          <svg
            width="42"
            height="42"
            viewBox="0 0 24 24"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
            <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
            <path d="M9.5 11.5l1.8 1.8 3.5-3.8" strokeWidth="2.3" />
          </svg>
        </div>

        <h1 className="mt-5 mb-0 text-[30px] font-bold tracking-[-0.5px]">
          Nhắc Nè
        </h1>
        <p className="mt-1.5 text-center text-[14px] text-[#6B6880] dark:text-[#A3A0B8]">
          Ghi nhanh, nhớ lâu, nhắc đúng giờ
        </p>

        {/* Thẻ đăng nhập */}
        <div className="mt-8 w-full rounded-[24px] bg-white dark:bg-[#1E1D29] p-5 shadow-[0_4px_20px_rgba(28,27,41,0.06)] dark:shadow-[0_4px_24px_rgba(0,0,0,0.35)] flex flex-col gap-4">
          {/* Nút Google */}
          <button
            type="button"
            disabled={submitting}
            onClick={handleGoogle}
            className="flex h-[50px] w-full items-center justify-center gap-3 rounded-[16px] border border-[#E4E2EE] dark:border-[#34324A] bg-white dark:bg-[#171622] text-[15px] font-semibold text-[#1C1B29] dark:text-[#F2F1F8] transition-transform active:scale-[0.99] disabled:opacity-50"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="#FBBC05"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
              />
              <path
                fill="#EA4335"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
              />
            </svg>
            Tiếp tục với Google
          </button>

          {/* Đường kẻ phân tách */}
          <div className="flex items-center gap-3">
            <span className="h-[1px] flex-1 bg-[#ECEAF3] dark:bg-[#2A2838]" />
            <span className="text-[12px] font-medium text-[#8A8798]">hoặc</span>
            <span className="h-[1px] flex-1 bg-[#ECEAF3] dark:bg-[#2A2838]" />
          </div>

          {/* Form Magic Link */}
          {emailSent ? (
            <div className="rounded-[16px] bg-[#EFEDFD] dark:bg-[#2B2650] p-4 text-center flex flex-col items-center gap-2">
              <CheckCircle2 className="h-7 w-7 text-[#5B4FE0] dark:text-[#C4BDFF]" />
              <p className="m-0 text-[14px] font-semibold text-[#1C1B29] dark:text-[#F2F1F8]">
                Đã gửi link đăng nhập!
              </p>
              <p className="m-0 text-[12px] text-[#6B6880] dark:text-[#C4BDFF]/90 leading-relaxed">
                Mở hộp thư <strong>{email}</strong> và bấm vào đường link để vào
                Nhắc Nè nhé.
              </p>
              <button
                type="button"
                onClick={() => {
                  setEmailSent(false);
                  setEmail('');
                }}
                className="mt-1 border-0 bg-transparent text-[13px] font-semibold text-[#5B4FE0] dark:text-[#C4BDFF]"
              >
                Dùng email khác
              </button>
            </div>
          ) : (
            <form onSubmit={handleMagicLink} className="flex flex-col gap-3">
              <div className="flex h-[50px] items-center gap-2.5 rounded-[14px] border border-[#E4E2EE] dark:border-[#34324A] bg-[#F9F8FC] dark:bg-[#171622] px-3.5 focus-within:border-[#5B4FE0]">
                <Mail className="h-[18px] w-[18px] flex-none text-[#8A8798]" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Nhập email của bạn..."
                  className="min-w-0 flex-1 border-0 bg-transparent text-[15px] text-[#1C1B29] dark:text-[#F2F1F8] placeholder:text-[#8A8798] outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={submitting || !email.trim()}
                className="h-[50px] w-full rounded-[16px] border-0 bg-[#5B4FE0] dark:bg-[#6A5CF5] text-[15px] font-bold text-white transition-transform active:scale-[0.99] disabled:opacity-50"
              >
                {submitting ? 'Đang gửi...' : 'Gửi link đăng nhập qua Email'}
              </button>
            </form>
          )}

          {error && (
            <p className="m-0 rounded-[12px] bg-[#FDECEC] dark:bg-[#3B1A1D] px-3 py-2 text-center text-[13px] font-medium text-[#B42318] dark:text-[#FCA5A5]">
              {error}
            </p>
          )}
        </div>

        {/* Dùng thử cục bộ */}
        <button
          type="button"
          onClick={onContinueAsGuest}
          className="mt-5 min-h-[44px] border-0 bg-transparent px-4 text-[13px] font-semibold text-[#6B6880] dark:text-[#A3A0B8] hover:text-[#5B4FE0]"
        >
          Dùng thử không cần tài khoản (lưu trên máy)
        </button>

        {/* Bản quyền */}
        <p className="mt-4 mb-0 text-center text-[12px] text-[#8A8798]">
          © {new Date().getFullYear()} Bản quyền thuộc về{' '}
          <a
            href="https://www.facebook.com/share/1CpvC24nwq/?mibextid=wwXIfr"
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-[#5B4FE0] dark:text-[#C4BDFF] no-underline hover:underline"
          >
            GiangHọcCode
          </a>
        </p>
      </div>
    </div>
  );
}
