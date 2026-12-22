import type React from 'react';
import { ChevronRight } from 'lucide-react';

interface SettingItemProps {
  icon: React.ReactNode;
  title: string;
  subtitle: string;
  onClick?: () => void;
  hasBorder?: boolean;
}

export const SettingItem = ({
  icon,
  title,
  subtitle,
  onClick,
  hasBorder = true
}: SettingItemProps) => (
  <button
    onClick={onClick}
    className={`flex items-center gap-4 px-4 py-3.5 active:bg-black/5 dark:active:bg-white/5 transition-colors w-full text-left ${
      hasBorder
        ? 'border-b border-black/5 dark:border-white/5'
        : ''
    }`}
  >
    <div className="w-[38px] h-[38px] flex-shrink-0 flex items-center justify-center rounded-[12px] bg-[#f5f5f7] dark:bg-[#161618] text-[#1d1d1f] dark:text-[#f5f5f7] border border-black/5 dark:border-white/5">
      {icon}
    </div>

    <div className="flex flex-col flex-1 overflow-hidden pr-2">
      <span className="text-[16px] font-medium text-[#1d1d1f] dark:text-[#f5f5f7] tracking-tight">
        {title}
      </span>

      <span className="text-[13px] text-[#86868b] dark:text-[#98989d] truncate mt-[1px]">
        {subtitle}
      </span>
    </div>

    <ChevronRight
      size={18}
      className="text-[#86868b] dark:text-[#98989d] flex-shrink-0"
    />
  </button>
);
