import { Construction } from "lucide-react"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"

type PlaceholderProps = {
  title: string
  description: string
}

const Placeholder = ({ title, description }: PlaceholderProps) => {
  return (
    <div className="mx-auto flex min-h-[calc(100vh-10rem)] w-full max-w-3xl items-center justify-center py-8">
      <Card className="w-full border-dashed">
        <CardHeader className="gap-4">
          <div className="flex size-12 items-center justify-center rounded-xl bg-muted text-muted-foreground">
            <Construction aria-hidden="true" />
          </div>
          <CardTitle>
            <h1 className="text-2xl sm:text-3xl">{title}</h1>
          </CardTitle>
          <CardDescription className="text-base leading-relaxed">
            {description}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="rounded-lg border border-dashed bg-muted/30 p-5 text-sm text-muted-foreground">
            Ushbu bo‘lim ustida ish olib borilmoqda. Yangiliklar tez orada
            taqdim etiladi.
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

export default Placeholder
