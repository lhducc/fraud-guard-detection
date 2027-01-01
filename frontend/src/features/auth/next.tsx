import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
export function Next({
  children,
  onClick,
}: {
  children: string;
  onClick?: () => void;
}) {
  return (
    <Button
      className="account-submit"
      type={onClick ? "button" : "submit"}
      onClick={onClick}
    >
      {children}
      <ArrowRight size={18} />
    </Button>
  );
}
