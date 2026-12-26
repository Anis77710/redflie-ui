'use client';
import WebImage from 'next/image';
import {
  useEffect,
  useId,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type ReactNode,
  type CSSProperties,
} from 'react';
import { UiText, useText } from './locale';
import * as Dialog from '@radix-ui/react-dialog';
import * as Dropdown from '@radix-ui/react-dropdown-menu';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleCheck,
  Ellipsis,
  Eye,
  EyeOff,
  Files,
  Image as ImageIcon,
  Info,
  LoaderCircle,
  Plus,
  Search,
  TriangleAlert,
  X,
  type LucideIcon,
} from 'lucide-react';
import { label, validUrl, type Account, type MediaItem, type Platform } from '@/services/core';

export const cx = (...args: (string | false | undefined | null | 0)[]) => args.filter(Boolean).join(' ');
export function Wing({ size = 38 }: { size?: number }) {
  return (
    <svg
      viewBox="0 0 44 40"
      fill="currentColor"
      width={size}
      height={size}
      className="wing"
      aria-hidden="true"
    >
      <path d="M2 6.5C1.75 5.25 2.34 4.6 3.66 4.6H21.2c6.1 0 11.1 3.8 12.4 9.3H15.25C8.7 13.9 3.35 11.75 2 6.5Z" />
      <path d="M8 16.3h24.8c-1.8 5.6-6.7 8.8-13.3 8.8H18c-5.2 0-9.1-3.2-10-8.8Z" />
      <path d="M16 27.45c4.6.3 7.6-.1 11.2-1.6-1.9 5.3-6.3 9.3-11.6 10.15l-3.2.44c-1 .15-1.7-.73-1.04-1.6Z" />
      <path d="M34.9 14c.3-5 3.2-8.3 7.3-8.5l-.5 3c-.48 3.1-3.05 5.2-6.8 5.5Z" />
    </svg>
  );
}
export function Brand({ href = '/', compact = false }: { href?: string; compact?: boolean }) {
  return (
    <a href={href} className="wordmark" aria-label="Redflie">
      <Wing />
      {!compact && <span>Redflie</span>}
    </a>
  );
}
export function PlatformMark({ platform, size = 20 }: { platform: Platform | string; size?: number }) {
  const grad = useId().replace(/:/g, '');
  return platform === 'Instagram' ? (
    <svg
      viewBox="0 0 32 32"
      role="img"
      className="platform"
      aria-label="Instagram"
      width={size}
      height={size}
    >
      <defs>
        <radialGradient id={grad} cx="25%" cy="105%" r="120%">
          <stop stopColor="#ffdc60" />
          <stop offset=".23" stopColor="#ff8a02" />
          <stop offset=".45" stopColor="#fb2646" />
          <stop offset=".72" stopColor="#d71793" />
          <stop offset="1" stopColor="#6942e4" />
        </radialGradient>
      </defs>
      <rect width="32" height="32" rx="9" fill={'url(#' + grad + ')'} />
      <g fill="none" stroke="white" strokeWidth="2.45">
        <rect x="5.9" y="5.9" width="20.2" height="20.2" rx="6.1" />
        <circle cx="16" cy="16" r="5.05" />
      </g>
      <circle cx="22.45" cy="9.7" fill="white" r="1.45" />
    </svg>
  ) : (
    <svg
      viewBox="0 0 32 32"
      role="img"
      className="platform"
      aria-label="Facebook"
      width={size}
      height={size}
    >
      <circle cx="16" cy="16" r="16" fill="#1877F2" />
      <path
        fill="white"
        d="M18.8 31.78V20.1h3.9l.75-4.69H18.8v-3.09c0-1.28.62-2.54 2.73-2.54h2.1v-4a26 26 0 0 0-3.73-.32c-3.8 0-6.29 2.31-6.29 6.52v3.43H9.5v4.69h4.11v11.74a16 16 0 0 0 5.19-.06Z"
      />
    </svg>
  );
}
export function Targets({ accounts, size = 17 }: { accounts: Account[]; size?: number }) {
  return (
    <span className="targets" title={accounts.map((a) => a.platform).join(' · ')}>
      {accounts.map((a) => (
        <PlatformMark platform={a.platform} size={size} key={a.id} />
      ))}
    </span>
  );
}
export function Avatar({
  name,
  src,
  size = 40,
  platform,
}: {
  name: string;
  src?: string;
  size?: number;
  platform?: Platform;
}) {
  const [failed, set] = useState('');
  return (
    <span
      className="avatar"
      aria-hidden="true"
      style={{ width: size, height: size, fontSize: size * 0.36 }}
    >
      {src && failed !== src && (src.startsWith('/art/') || validUrl(src)) ? (
        <WebImage
          unoptimized
          width={size}
          height={size}
          src={src.replace(/^\/art\/textiles([01])\.webp$/, '/art/thumb$1.webp')}
          referrerPolicy="no-referrer"
          alt=""
          onError={() => set(src)}
        />
      ) : (
        name
          .trim()
          .split(' ')
          .map((s) => s[0])
          .join('')
          .slice(0, 2)
          .toUpperCase()
      )}
      {platform && (
        <span className="avatar-brand">
          <PlatformMark size={Math.round(size * 0.44)} platform={platform} />
        </span>
      )}
    </span>
  );
}
export function MediaView({
  item,
  alt = '',
  controls = false,
  cls = '',
  priority = false,
}: {
  item?: MediaItem | string;
  alt?: string;
  controls?: boolean;
  cls?: string;
  priority?: boolean;
}) {
  const [broken, setBroken] = useState('');
  const url = typeof item === 'string' ? item : item?.url;
  const video = typeof item !== 'string' && item?.type.startsWith('video');
  if (!url || url === broken || (!url.startsWith('/art/') && !validUrl(url)))
    return (
      <span className={cx('unavailable-media', cls)} title={url ? 'Preview unavailable' : 'No media'}>
        <ImageIcon size={22} />
      </span>
    );
  return video ? (
    <video
      className={cls}
      controls={controls}
      muted={!controls}
      aria-label={alt || 'Post video'}
      playsInline
      preload="metadata"
      onError={() => setBroken(url)}
      src={url}
    />
  ) : (
    <WebImage
      unoptimized
      width={(typeof item !== 'string' && item?.width) || 840}
      height={(typeof item !== 'string' && item?.height) || 840}
      className={cls}
      src={
        cls === 'post-thumb' ? url.replace(/^\/art\/textiles([01])\.webp$/, '/art/thumb$1.webp') : url
      }
      referrerPolicy="no-referrer"
      alt={alt}
      loading={priority ? 'eager' : 'lazy'}
      decoding="async"
      onError={() => setBroken(url)}
    />
  );
}
type BtnProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'style'> & {
  href?: string;
  variant?: 'primary' | 'outline' | 'ghost' | 'danger' | 'soft' | 'white' | 'dark';
  size?: 'sm' | 'lg';
  icon?: LucideIcon;
  end?: LucideIcon;
  busy?: string;
  external?: boolean;
  style?: CSSProperties;
};
export function Button({
  href,
  variant = 'primary',
  size,
  icon: Icon,
  end: End,
  busy,
  disabled,
  className,
  children,
  type = 'button',
  external,
  style,
  ...props
}: BtnProps) {
  const cls = cx('btn', variant, size, className);
  const inside = (
    <>
      {busy ? (
        <LoaderCircle size={17} className="spin" />
      ) : Icon ? (
        <Icon size={size === 'sm' ? 15 : 18} />
      ) : null}
      {<UiText>{busy || children}</UiText>}
      {!busy && End && <End size={size === 'sm' ? 15 : 17} />}
    </>
  );
  if (href && !disabled && !busy)
    return (
      <a
        className={cls}
        style={style}
        href={href}
        target={external ? '_blank' : undefined}
        rel={external ? 'noopener noreferrer' : undefined}
        title={props.title}
        aria-label={props['aria-label']}
      >
        {inside}
      </a>
    );
  return (
    <button
      {...props}
      type={type}
      className={cls}
      style={style}
      disabled={!!busy || disabled}
      aria-busy={!!busy || undefined}
      title={props.title || (disabled ? 'Complete the required fields to continue' : undefined)}
    >
      {inside}
    </button>
  );
}
export function IconButton({
  icon: Icon,
  label: text,
  href,
  className,
  size = 18,
  ...props
}: {
  icon: LucideIcon;
  label: string;
  href?: string;
  size?: number;
} & ButtonHTMLAttributes<HTMLButtonElement>) {
  const cls = cx('icon-btn', className);
  return href && !props.disabled ? (
    <a href={href} className={cls} title={text} aria-label={text}>
      <Icon size={size} />
    </a>
  ) : (
    <button type="button" {...props} aria-label={text} title={text} className={cls}>
      <Icon size={size} />
    </button>
  );
}
export type MenuItem = {
  name: string;
  href?: string;
  run?: () => void;
  icon?: LucideIcon;
  danger?: boolean;
  disabled?: string;
  divider?: boolean;
  active?: boolean;
  note?: string;
};
export function Menu({
  items,
  trigger,
  header,
  label = 'More actions',
  align = 'end',
  className = '',
}: {
  items: (MenuItem | false | undefined | null)[];
  trigger?: ReactNode;
  header?: ReactNode;
  label?: string;
  align?: 'start' | 'center' | 'end';
  className?: string;
}) {
  return (
    <Dropdown.Root modal={false}>
      <Dropdown.Trigger
        className={cx(trigger ? 'menu-trigger' : 'icon-btn', className)}
        title={label}
        aria-label={label}
      >
        {trigger || <Ellipsis size={19} />}
      </Dropdown.Trigger>
      <Dropdown.Portal>
        <Dropdown.Content sideOffset={7} collisionPadding={12} align={align} className="context-menu">
          {header && <Dropdown.Label className="menu-head">{header}</Dropdown.Label>}
          {items.map((v, i) => {
            if (!v) return null;
            const I = v.icon;
            const text = (
              <>
                {I && <I size={17} />}
                <span className="flex-1">
                  <UiText>{v.name}</UiText>
                  {v.note && <small className="block">{v.note}</small>}
                </span>
                {v.active && <Check size={16} />}
              </>
            );
            return (
              <div key={i}>
                {v.divider && <Dropdown.Separator className="menu-sep" />}
                <Dropdown.Item
                  asChild={!!v.href}
                  className={cx('menu-item', v.danger && 'danger-text', v.active && 'chosen')}
                  onSelect={() => v.run?.()}
                  disabled={!!v.disabled}
                  title={v.disabled}
                >
                  {v.href ? <a href={v.href}>{text}</a> : text}
                </Dropdown.Item>
              </div>
            );
          })}
        </Dropdown.Content>
      </Dropdown.Portal>
    </Dropdown.Root>
  );
}
export function Modal({
  open = true,
  onClose,
  title,
  children,
  footer,
  drawer = false,
  size = '',
  className = '',
  busy = false,
}: {
  open?: boolean;
  onClose: () => void;
  title: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  drawer?: boolean;
  size?: '' | 'wide' | 'narrow' | 'full';
  className?: string;
  busy?: boolean;
}) {
  const returnFocus = useRef<HTMLElement | null>(null);
  return (
    <Dialog.Root
      open={open}
      onOpenChange={(v) => {
        if (!v && !busy) onClose();
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="scrim" />
        <Dialog.Content
          className={cx('modal-box', drawer && 'drawer', size, className)}
          aria-describedby={undefined}
          onOpenAutoFocus={(e) => {
            returnFocus.current = document.activeElement as HTMLElement;
            const el = (e.target as HTMLElement).querySelector<HTMLElement>('[data-initial]');
            if (el) {
              e.preventDefault();
              el.focus();
            }
          }}
          onCloseAutoFocus={(e) => {
            e.preventDefault();
            returnFocus.current?.focus({ preventScroll: true });
          }}
        >
          <div className="modal-head">
            <Dialog.Title>
              <UiText>{title}</UiText>
            </Dialog.Title>
            <Dialog.Close className="icon-btn" disabled={busy} aria-label="Close" title="Close">
              <X size={20} />
            </Dialog.Close>
          </div>
          <div className="modal-body">{children}</div>
          {footer && <div className="modal-foot">{footer}</div>}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
export function Header({
  title,
  sub,
  actions,
  back,
  badge,
}: {
  title: ReactNode;
  sub?: ReactNode;
  actions?: ReactNode;
  back?: string;
  badge?: ReactNode;
}) {
  return (
    <div className="page-head">
      <div className="min-w-0">
        <div className="row head-title">
          {back && <IconButton icon={ArrowLeft} label="Go back" href={back} />}
          <h1>
            <UiText>{title}</UiText>
          </h1>
          {badge}
        </div>
        {sub && (
          <p className="page-sub">
            <UiText>{sub}</UiText>
          </p>
        )}
      </div>
      {actions && <div className="actions">{actions}</div>}
    </div>
  );
}
export function Panel({
  title,
  action,
  children,
  className = '',
  id,
  style,
}: {
  title?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  id?: string;
  style?: CSSProperties;
}) {
  return (
    <section id={id} className={cx('card', className)} style={style}>
      {(title || action) && (
        <div className="card-head">
          <h2>
            <UiText>{title}</UiText>
          </h2>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}
export function Empty({
  icon: Icon = Files,
  title,
  sub,
  children,
  compact = false,
}: {
  icon?: LucideIcon;
  title: string;
  sub?: string;
  children?: ReactNode;
  compact?: boolean;
}) {
  return (
    <div className={cx('empty', compact && 'compact')}>
      <div className="icon-tile">
        <Icon size={compact ? 21 : 26} />
      </div>
      <h3>
        <UiText>{title}</UiText>
      </h3>
      {sub && (
        <p>
          <UiText>{sub}</UiText>
        </p>
      )}
      {children && <div className="actions justify-center">{children}</div>}
    </div>
  );
}
export function Alert({
  tone = 'info',
  children,
  action,
}: {
  tone?: 'info' | 'error' | 'warn' | 'success';
  children: ReactNode;
  action?: ReactNode;
}) {
  const Icon =
    tone === 'warn'
      ? TriangleAlert
      : tone === 'error'
        ? AlertCircle
        : tone === 'success'
          ? CircleCheck
          : Info;
  return (
    <div className={'alert-bar ' + tone} role={tone === 'error' ? 'alert' : 'status'}>
      <Icon size={18} />
      <div className="flex-1 min-w-0">
        <UiText>{children}</UiText>
      </div>
      {action}
    </div>
  );
}
export function ErrorBox({
  retry,
  message = 'We couldn’t load this page.',
}: {
  retry: () => void;
  message?: string;
}) {
  return (
    <div className="card">
      <Empty title="Something went wrong" sub={message} icon={AlertCircle}>
        <Button onClick={retry}>Try again</Button>
        <Button variant="outline" onClick={() => history.back()}>
          Go back
        </Button>
      </Empty>
    </div>
  );
}
export function Pill({
  children,
  tone = 'neutral',
  dot = false,
}: {
  children: ReactNode;
  tone?: string;
  dot?: boolean;
}) {
  return (
    <span className={'pill ' + tone}>
      {dot && <i />}
      <UiText>{children}</UiText>
    </span>
  );
}
export function Status({ value }: { value: string }) {
  const s = label(value);
  const tone = [
    'Active',
    'Published',
    'Sent',
    'Resolved',
    'Completed',
    'Visible',
    'Success',
    'Ready',
    'Connected',
  ].includes(s)
    ? 'success'
    : ['Publishing', 'Scheduled', 'Queued', 'Trial', 'Invited', 'Outbox events'].includes(s)
      ? 'info'
      : [
            'Failed',
            'Suspended',
            'Past due',
            'High',
            'Expired',
            'Error',
            'Removed',
            'Partially published',
          ].includes(s)
        ? 'error'
        : ['Paused', 'Open', 'Medium', 'Expiring', 'Pending', 'Hidden'].includes(s)
          ? 'warn'
          : 'neutral';
  return (
    <Pill tone={tone} dot>
      {s}
    </Pill>
  );
}
export function Field({
  label,
  helper,
  error,
  children,
  wide = false,
  counter,
}: {
  label: string;
  helper?: ReactNode;
  error?: string;
  children: ReactNode;
  wide?: boolean;
  counter?: ReactNode;
}) {
  return (
    <label className={cx('field', wide && 'span-all', !!error && 'invalid')}>
      <span className="field-title">
        <UiText>{label}</UiText>
        {counter && <small>{counter}</small>}
      </span>
      {children}
      {error ? (
        <small role="alert" className="danger-text">
          <UiText>{error}</UiText>
        </small>
      ) : (
        helper && (
          <small>
            <UiText>{helper}</UiText>
          </small>
        )
      )}
    </label>
  );
}
export function Password({
  value,
  onChange,
  placeholder = '8–128 characters',
  autoComplete = 'new-password',
  minimum = 8,
  onBlur,
}: {
  value: string;
  onChange: (s: string) => void;
  placeholder?: string;
  autoComplete?: string;
  minimum?: number;
  onBlur?: () => void;
}) {
  const [show, set] = useState(false);
  return (
    <span className="password-wrap">
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onBlur={onBlur}
        type={show ? 'text' : 'password'}
        minLength={minimum}
        maxLength={128}
        placeholder={placeholder}
        autoComplete={autoComplete}
      />
      <IconButton
        icon={show ? EyeOff : Eye}
        onClick={(e) => {
          e.preventDefault();
          set(!show);
        }}
        label={show ? 'Hide password' : 'Show password'}
      />
    </span>
  );
}
export type Option = string | { id: string; label: string };
export function Select({
  value,
  options,
  onChange,
  label,
  disabled = false,
  placeholder,
}: {
  value: string;
  options: Option[];
  onChange: (v: string) => void;
  label: string;
  disabled?: boolean;
  placeholder?: string;
}) {
  const t = useText();
  return (
    <span className="select-wrap">
      <select
        aria-label={label}
        disabled={disabled}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      >
        {placeholder && <option value="">{t(placeholder)}</option>}
        {options.map((opt) => (
          <option
            value={typeof opt === 'string' ? opt : opt.id}
            key={typeof opt === 'string' ? opt : opt.id}
          >
            {t(typeof opt === 'string' ? opt : opt.label)}
          </option>
        ))}
      </select>
      <ChevronDown size={15} />
    </span>
  );
}
export function SearchBox({
  value,
  onChange,
  placeholder = 'Search',
  className = '',
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  className?: string;
}) {
  const t = useText();
  return (
    <div className={'search-box ' + className}>
      <Search size={18} />
      <input
        type="search"
        aria-label={t(placeholder)}
        value={value}
        placeholder={t(placeholder)}
        onChange={(e) => onChange(e.target.value)}
      />
      {value && <IconButton label="Clear search" icon={X} onClick={() => onChange('')} />}
    </div>
  );
}
export function Tabs({
  options,
  value,
  onChange,
  label = 'Options',
  kind = 'segmented',
}: {
  options: Option[];
  value: string;
  onChange: (v: string) => void;
  label?: string;
  kind?: 'segmented' | 'pills' | 'underline';
}) {
  return (
    <div role="group" aria-label={label} className={'choices ' + kind}>
      {options.map((o) => {
        const id = typeof o === 'string' ? o : o.id;
        return (
          <button key={id} type="button" aria-pressed={id === value} onClick={() => onChange(id)}>
            <UiText>{typeof o === 'string' ? o : o.label}</UiText>
          </button>
        );
      })}
    </div>
  );
}
export function Switch({
  checked,
  onChange,
  label,
  disabled = false,
  title,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  disabled?: boolean;
  title?: string;
}) {
  return (
    <button
      type="button"
      title={title || label}
      className="toggle"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
    >
      <span />
    </button>
  );
}
export function Meter({
  value,
  limit,
  label,
  reverse = false,
}: {
  value: number;
  limit: number;
  label: string;
  reverse?: boolean;
}) {
  const t = useText();
  return (
    <div className="meter-box">
      <div className="spread">
        <span>
          <UiText>{label}</UiText>
        </span>
        <span>
          {!limit && value && !reverse
            ? `${value} previously used`
            : t(
                `${reverse ? Math.max(0, limit - value) : value} of ${limit} ${reverse ? 'left' : 'used'}`,
                `${limit} मध्ये ${reverse ? Math.max(0, limit - value) : value} ${reverse ? 'बाँकी' : 'प्रयोग'}`,
              )}
        </span>
      </div>
      <div
        className="meter"
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={limit || 1}
        aria-valuenow={Math.min(value, limit)}
      >
        <div style={{ width: Math.min(100, limit ? (value / limit) * 100 : 0) + '%' }} />
      </div>
    </div>
  );
}
export function Pagination({
  page,
  total,
  size,
  setPage,
  setSize,
}: {
  page: number;
  total: number;
  size: number;
  setPage: (n: number) => void;
  setSize?: (n: number) => void;
}) {
  const pages = Math.max(1, Math.ceil(total / size));
  if (total === 0) return null;
  return (
    <div className="pager">
      <div className="row text-muted">
        <span>
          {(page - 1) * size + 1}–{Math.min(total, page * size)} of {total}
        </span>
        {setSize && (
          <Select
            label="Rows per page"
            value={String(size)}
            onChange={(v) => {
              setSize(+v);
              setPage(1);
            }}
            options={['10', '25', '50']}
          />
        )}
      </div>
      <div className="row gap-1">
        <IconButton
          label={page === 1 ? 'Already on the first page' : 'Previous'}
          disabled={page <= 1}
          icon={ChevronLeft}
          onClick={() => setPage(page - 1)}
        />
        {Array.from({ length: pages }, (_, i) => i + 1)
          .filter((n) => Math.abs(n - page) < 3)
          .map((n) => (
            <button
              type="button"
              key={n}
              className="icon-btn"
              aria-current={n === page ? 'page' : undefined}
              onClick={() => setPage(n)}
            >
              {n}
            </button>
          ))}
        <IconButton
          label={page === pages ? 'Already on the last page' : 'Next'}
          disabled={page === pages}
          icon={ChevronRight}
          onClick={() => setPage(page + 1)}
        />
      </div>
    </div>
  );
}
export function Skeleton({ small = false }: { small?: boolean }) {
  return (
    <div className="skel" aria-label="Loading" role="status">
      {!small && (
        <>
          <div className="bone h-9 w-48" />
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="bone h-32" />
            ))}
          </div>
        </>
      )}
      {[1, 2, 3].map((n) => (
        <div key={n} className="bone h-16" />
      ))}
    </div>
  );
}
export function Accordion({ items }: { items: string[][] }) {
  const [active, set] = useState(-1);
  return (
    <div className="accordion">
      {items.map(([q, a], i) => (
        <div key={q}>
          <button aria-expanded={active === i} onClick={() => set(i === active ? -1 : i)}>
            {q}
            {active === i ? <X size={18} /> : <Plus size={18} />}
          </button>
          {active === i && <p>{a}</p>}
        </div>
      ))}
    </div>
  );
}
export function InlineLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} className="inline-link">
      <UiText>{children}</UiText>
      <ArrowRight size={14} />
    </a>
  );
}
export function useDebounce<T>(value: T, interval = 190) {
  const [debounced, set] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => set(value), interval);
    return () => clearTimeout(id);
  }, [value, interval]);
  return debounced;
}
export function toggleItem<T>(items: T[], item: T) {
  return items.includes(item) ? items.filter((i) => i !== item) : [...items, item];
}
