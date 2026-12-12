import { Info } from "lucide-react";
import { useId, useState, type ReactNode } from "react";

import { t } from "@/lib/i18n";

/** 설정 창 행의 컨트롤이 받는 접근성 속성(이름·설명 연결). `id`는 검색이 초점을 줄 때 쓴다. */
export type ControlProps = {
  id: string;
  "aria-labelledby": string;
  "aria-describedby": string;
};

/** 검색 결과가 초점을 줄 컨트롤 id. 조절 값 입력칸은 `tuning-<key>`를 따로 쓴다. */
export const controlId = (rowId: string) => `ctl-${rowId}`;
/** 행 전체(스크롤 대상) id. */
export const rowDomId = (rowId: string) => `row-${rowId}`;

type SettingRowProps = {
  /** 검색·스크롤·초점에 쓰는 행 이름. */
  rowId: string;
  label: ReactNode;
  /** 회색 한 줄 설명(시안 C). 모든 행에 둔다. */
  description: ReactNode;
  /** 한 줄로 못 담는 긴 설명. 있으면 제목 옆 (i)로 펼친다. */
  detail?: string;
  /** 컨트롤을 제목 아래 한 줄로 놓는다(폭이 넓은 입력칸). */
  isStacked?: boolean;
  /** 컨트롤. 받은 속성을 그대로 펴 준다. */
  children: (props: ControlProps) => ReactNode;
  /** 설명 아래에 붙는 부가 줄(오류·경고). */
  extra?: ReactNode;
};

/** 설정 행(docs/design.md 1-1 시안 C): 제목 + 컨트롤, 그 아래 회색 한 줄 설명, 긴 설명은 (i)로 펼친다. */
export function SettingRow({
  rowId,
  label,
  description,
  detail,
  isStacked,
  children,
  extra,
}: SettingRowProps) {
  const uid = useId();
  const [isOpen, setIsOpen] = useState(false);
  const labelId = `${uid}-label`;
  const descId = `${uid}-desc`;
  const detailId = `${uid}-detail`;
  const control = children({
    id: controlId(rowId),
    "aria-labelledby": labelId,
    "aria-describedby": descId,
  });
  const title = (
    <span className="flex min-w-0 flex-1 items-center gap-1">
      <label id={labelId} htmlFor={controlId(rowId)} className="min-w-0">
        {label}
      </label>
      {detail && (
        <button
          type="button"
          aria-label={t.settings.window.moreInfo}
          aria-expanded={isOpen}
          aria-controls={detailId}
          onClick={() => setIsOpen((open) => !open)}
          className={`-m-0.5 rounded-full p-0.5 hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-none ${isOpen ? "text-foreground" : "text-muted-foreground"}`}
        >
          <Info className="size-3.5" aria-hidden />
        </button>
      )}
    </span>
  );
  return (
    <div
      id={rowDomId(rowId)}
      data-setting-row={rowId}
      tabIndex={-1}
      className="flex scroll-mt-2 flex-col gap-0.5 py-1 text-sm outline-none"
    >
      {isStacked ? (
        <>
          {title}
          {control}
        </>
      ) : (
        <div className="flex min-h-6 items-center gap-2">
          {title}
          {control}
        </div>
      )}
      <p id={descId} data-setting-desc className="text-xs text-pretty text-muted-foreground">
        {description}
      </p>
      {detail && isOpen && (
        <p
          id={detailId}
          className="rounded-md bg-background/60 px-1.5 py-1 text-xs text-pretty text-muted-foreground"
        >
          {detail}
        </p>
      )}
      {extra}
    </div>
  );
}

/** 페이지 머리: 제목 + 무엇을 하는 페이지인지 + 적용 범위 한 줄. */
export function PageHeader({
  name,
  summary,
  scope,
}: {
  name: string;
  summary: string;
  scope: string;
}) {
  return (
    <header className="mb-4">
      <h2 className="text-[15px] font-semibold">{name}</h2>
      <p className="text-xs text-muted-foreground">
        {summary} {scope}
      </p>
    </header>
  );
}
