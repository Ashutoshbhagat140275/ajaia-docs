import type * as React from 'react';

export type Role = 'owner' | 'editor' | 'viewer';
export type UserColor = 'alice' | 'bob' | 'carol';
export type IconName = 'doc' | 'search' | 'plus' | 'upload' | 'more' | 'close' | 'check' | 'alert' | 'back' | 'undo' | 'redo' | 'ul' | 'ol' | 'codeblock' | 'link' | 'left' | 'center' | 'right' | 'share' | 'trash' | 'users';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> { variant?: 'primary' | 'secondary' | 'ghost' | 'danger'; size?: 'md' | 'sm'; icon?: IconName }
export declare function Button(props: ButtonProps): React.ReactElement;
export interface IconButtonProps { icon: IconName; label: string; onClick?: () => void }
export declare function IconButton(props: IconButtonProps): React.ReactElement;
export interface TextFieldProps { label: string; hideLabel?: boolean; search?: boolean; id?: string; type?: string; placeholder?: string; value?: string; hint?: string; error?: string; list?: string; style?: React.CSSProperties }
export declare function TextField(props: TextFieldProps): React.ReactElement;
export interface SelectFieldProps { label: string; hideLabel?: boolean; id?: string; options: string[]; value?: string; style?: React.CSSProperties }
export declare function SelectField(props: SelectFieldProps): React.ReactElement;
export interface TabsProps { tabs: { id: string; label: string; count?: number }[]; active: string; label?: string }
export declare function Tabs(props: TabsProps): React.ReactElement;
export interface AvatarProps { name: string; color: UserColor; size?: 'sm' | 'md'; title?: string }
export declare function Avatar(props: AvatarProps): React.ReactElement;
export interface RoleBadgeProps { role: Role }
export declare function RoleBadge(props: RoleBadgeProps): React.ReactElement;
export interface SaveStatusProps { state: 'saved' | 'saving' | 'failed' | 'failed-final' | 'conflict' }
export declare function SaveStatus(props: SaveStatusProps): React.ReactElement;
export interface LiveStatusProps { state: 'live' | 'reconnecting' | 'offline' | 'connecting' }
export declare function LiveStatus(props: LiveStatusProps): React.ReactElement;
export interface PresenceBarProps { people: { name: string; color: UserColor; role: Role; you?: boolean }[] }
export declare function PresenceBar(props: PresenceBarProps): React.ReactElement;
export interface AppHeaderProps { user: { name: string; color: UserColor } }
export declare function AppHeader(props: AppHeaderProps): React.ReactElement;
export interface DocumentRowProps { title: string; owner: { name: string; color: UserColor; you?: boolean }; role: Role; edited: string; exact?: string }
export declare function DocumentRow(props: DocumentRowProps): React.ReactElement;
export interface DocumentTableProps { rows: DocumentRowProps[]; label?: string }
export declare function DocumentTable(props: DocumentTableProps): React.ReactElement;
export declare function RowMenu(props: {}): React.ReactElement;
export interface EditorToolbarProps { active?: ('bold' | 'italic' | 'underline' | 'strike' | 'code' | 'bullet' | 'ordered' | 'codeblock' | 'link' | 'left' | 'center' | 'right')[]; style?: 'Normal text' | 'Heading 1' | 'Heading 2' | 'Heading 3'; noRedo?: boolean }
export declare function EditorToolbar(props: EditorToolbarProps): React.ReactElement;
export interface DialogProps { title: string; children?: React.ReactNode; footer?: React.ReactNode }
export declare function Dialog(props: DialogProps): React.ReactElement;
export interface ToastProps { tone?: 'success' | 'error'; message: string }
export declare function Toast(props: ToastProps): React.ReactElement;
export interface BannerProps { tone?: 'warning' | 'danger' | 'neutral'; message: string; action?: React.ReactNode }
export declare function Banner(props: BannerProps): React.ReactElement;
export interface EmptyStateProps { title: string; text?: string; icon?: IconName; actions?: React.ReactNode }
export declare function EmptyState(props: EmptyStateProps): React.ReactElement;
export interface SkeletonProps { rows?: number }
export declare function Skeleton(props: SkeletonProps): React.ReactElement;
export interface IconProps { name: IconName; className?: string }
export declare function Icon(props: IconProps): React.ReactElement;

declare global { interface Window { AjaiaDocs: { Button: typeof Button; IconButton: typeof IconButton; TextField: typeof TextField; SelectField: typeof SelectField; Tabs: typeof Tabs; Avatar: typeof Avatar; RoleBadge: typeof RoleBadge; SaveStatus: typeof SaveStatus; LiveStatus: typeof LiveStatus; PresenceBar: typeof PresenceBar; AppHeader: typeof AppHeader; DocumentRow: typeof DocumentRow; DocumentTable: typeof DocumentTable; RowMenu: typeof RowMenu; EditorToolbar: typeof EditorToolbar; Dialog: typeof Dialog; Toast: typeof Toast; Banner: typeof Banner; EmptyState: typeof EmptyState; Skeleton: typeof Skeleton; Icon: typeof Icon } } }
