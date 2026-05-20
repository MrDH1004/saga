"use client";

type Props = {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (v: number) => void;
};

export default function SliderField({ label, value, min, max, step = 1, onChange }: Props) {
  return (
    <div className="flex flex-col gap-1">
      <div className="flex justify-between items-center">
        <span className="text-xs text-t2">{label}</span>
        <span className="text-xs font-mono text-t1 bg-bg3 px-1.5 py-0.5 rounded min-w-[2.5rem] text-center">
          {value}
        </span>
      </div>
      <input
        type="range" min={min} max={max} step={step} value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full h-1.5 appearance-none bg-bg3 rounded-full accent-red cursor-pointer"
      />
      <div className="flex justify-between text-[10px] text-t2">
        <span>{min}</span><span>{max}</span>
      </div>
    </div>
  );
}
