import Link from "next/link"

const Index = () => {
  return (
    <Link
      href="/"
      className="flex shrink-0 items-center gap-2 rounded-lg outline-offset-4 lg:w-60"
      aria-label="Talimio bosh sahifa"
    >
      <span className="hidden text-xl font-semibold tracking-tight sm:inline">
        Talimio
      </span>
    </Link>
  )
}

export default Index
