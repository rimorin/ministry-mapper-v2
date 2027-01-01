import { FC, ReactNode } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from "@/components/ui/card";

import { authCardClass } from "./authcard";

interface AuthContainerProps {
  children: ReactNode;
  title: string;
  subtitle?: string;
  icon?: ReactNode;
}

const AuthContainer: FC<AuthContainerProps> = ({
  children,
  title,
  subtitle,
  icon
}) => (
  <Card className={authCardClass}>
    <CardHeader className="text-center pb-2">
      {icon && (
        <div className="mx-auto mb-2 flex size-12 items-center justify-center rounded-full bg-muted text-2xl">
          {icon}
        </div>
      )}
      <CardTitle className="text-2xl font-semibold tracking-tight">
        {title}
      </CardTitle>
      {subtitle && (
        <CardDescription className="mt-1 text-sm">{subtitle}</CardDescription>
      )}
    </CardHeader>
    <CardContent>{children}</CardContent>
  </Card>
);

export default AuthContainer;
