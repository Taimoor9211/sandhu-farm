import { cva, } from "class-variance-authority"
import { cn } from "cn"
import { Slot } from "radix-ui"

const buttonVariants = cva(
  "group/button inline-flex shrink-0 items-center justify-center rounded-full border border-transparent bg-clip-padding text-sm font-semibold whitespace-nowrap transition-all outline-none select-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 active:not-aria-[haspopup]:scale-[0.97] disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default: "bg-primary-gradient text-white shadow-[0_8px_18px_-12px_rgb(var(--rgb-fern-600)/0.9)] hover:shadow-[0_10px_24px_-8px_rgb(var(--rgb-fern-600)/0.6)] hover:brightness-105",
        primary: "bg-primary-gradient text-white shadow-[0_8px_18px_-12px_rgb(var(--rgb-fern-600)/0.9)] hover:shadow-[0_10px_24px_-8px_rgb(var(--rgb-fern-600)/0.6)] hover:brightness-105",
        brand: "bg-primary-gradient text-white shadow-[0_8px_18px_-12px_rgb(var(--rgb-fern-600)/0.9)] hover:shadow-[0_10px_24px_-8px_rgb(var(--rgb-fern-600)/0.6)] hover:brightness-105",
        outline: "border-border bg-card text-foreground hover:border-fern-200 hover:bg-fern-50 aria-expanded:bg-fern-50 dark:bg-white/[0.04] dark:hover:border-fern-500/30 dark:hover:bg-fern-500/10",
        secondary: "border-border bg-card text-foreground hover:border-fern-200 hover:bg-fern-50 aria-expanded:bg-fern-50 dark:bg-white/[0.04] dark:hover:border-fern-500/30 dark:hover:bg-fern-500/10",
        ghost:
          "hover:bg-muted hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground dark:hover:bg-muted/50",
        destructive: "bg-linear-to-r from-red-500 to-red-600 text-white shadow-[0_8px_18px_-12px_var(--color-red-600)] hover:brightness-105",
        danger: "bg-linear-to-r from-red-500 to-red-600 text-white shadow-[0_8px_18px_-12px_var(--color-red-600)] hover:brightness-105",
        link: "text-primary underline-offset-4 hover:underline",
      },
      size: {
        default:
          "h-8 gap-1.5 px-2.5 has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2",
        xs: "h-6 gap-1 rounded-full px-2 text-xs in-data-[slot=button-group]:rounded-full has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 [&_svg:not([class*='size-'])]:size-3",
        sm: "h-7 gap-1 rounded-full px-2.5 text-[0.8rem] in-data-[slot=button-group]:rounded-full has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 [&_svg:not([class*='size-'])]:size-3.5",
        lg: "h-9 gap-1.5 px-2.5 has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2",
        md: "h-10 gap-2 px-4",
        icon: "size-8",
        "icon-xs":
          "size-6 rounded-full in-data-[slot=button-group]:rounded-full [&_svg:not([class*='size-'])]:size-3",
        "icon-sm":
          "size-7 rounded-full in-data-[slot=button-group]:rounded-full",
        "icon-lg": "size-9",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function Button({
  className,
  variant = "default",
  size = "default",
  asChild = false,
  ...props
}) {
  const Comp = asChild ? Slot.Root : "button"

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button }
