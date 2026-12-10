import React from 'react';

export function PhoneFrame({
  title,
  role,
  label,
  children,
}: {
  title: string;
  role: string;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <section
      aria-label={label}
      className="mx-auto flex min-h-[520px] w-full max-w-[300px] flex-col gap-3.5 rounded-[40px] border-8 border-[#15171A] bg-white px-[18px] py-[22px]"
    >
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-[15px] font-semibold tracking-[-0.01em] text-[#15171A]">{title}</h2>
        <span className="text-xs text-[#5B636C]">{role}</span>
      </div>
      {children}
    </section>
  );
}
