"use client";

import type { ReactNode, InputHTMLAttributes, TextareaHTMLAttributes } from "react";
import { digitsToCents, maskCents } from "@/lib/money";

type Base = {
  id: string;
  label: string;
  hint?: string;
  erro?: string;
  children: ReactNode;
  className?: string;
  obrigatorio?: boolean;
};

export function Campo({ id, label, hint, erro, children, className = "", obrigatorio }: Base) {
  return (
    <div className={`campo ${erro ? "campo--erro" : ""} ${className}`}>
      <div className="campo__topo">
        <label htmlFor={id}>
          {label}
          {obrigatorio ? <span className="campo__obrig">*</span> : null}
        </label>
        {hint ? <span className="campo__dica">{hint}</span> : null}
      </div>
      {children}
      {erro ? <p className="campo__erro">{erro}</p> : null}
    </div>
  );
}

type TextoProps = InputHTMLAttributes<HTMLInputElement> & {
  id: string;
  label: string;
  hint?: string;
  erro?: string;
  obrigatorio?: boolean;
  className?: string;
};

export function CampoTexto({ id, label, hint, erro, obrigatorio, className, ...resto }: TextoProps) {
  return (
    <Campo id={id} label={label} hint={hint} erro={erro} obrigatorio={obrigatorio} className={className}>
      <input id={id} className="entrada" aria-invalid={Boolean(erro)} {...resto} />
    </Campo>
  );
}

type AreaProps = TextareaHTMLAttributes<HTMLTextAreaElement> & {
  id: string;
  label: string;
  hint?: string;
  erro?: string;
  obrigatorio?: boolean;
  className?: string;
  children?: ReactNode;
};

export function CampoArea({
  id,
  label,
  hint,
  erro,
  obrigatorio,
  className,
  children,
  ...resto
}: AreaProps) {
  return (
    <Campo id={id} label={label} hint={hint} erro={erro} obrigatorio={obrigatorio} className={className}>
      <textarea id={id} className="entrada entrada--area" aria-invalid={Boolean(erro)} {...resto} />
      {children}
    </Campo>
  );
}

export function CampoDinheiro({
  id,
  label,
  valor,
  onChange,
  hint,
  erro,
  obrigatorio,
}: {
  id: string;
  label: string;
  valor: number;
  onChange: (valor: number) => void;
  hint?: string;
  erro?: string;
  obrigatorio?: boolean;
}) {
  return (
    <Campo id={id} label={label} hint={hint} erro={erro} obrigatorio={obrigatorio}>
      <div className="dinheiro">
        <span aria-hidden>R$</span>
        <input
          id={id}
          inputMode="numeric"
          autoComplete="off"
          value={maskCents(valor)}
          onChange={(evento) => onChange(digitsToCents(evento.target.value))}
          aria-invalid={Boolean(erro)}
        />
      </div>
    </Campo>
  );
}

export function CampoData({
  id,
  label,
  valor,
  onChange,
  erro,
  hint,
}: {
  id: string;
  label: string;
  valor: string;
  onChange: (valor: string) => void;
  erro?: string;
  hint?: string;
}) {
  return (
    <Campo id={id} label={label} erro={erro} hint={hint}>
      <input
        id={id}
        type="date"
        className="entrada entrada--data"
        value={valor}
        onChange={(evento) => onChange(evento.target.value)}
        aria-invalid={Boolean(erro)}
      />
    </Campo>
  );
}
