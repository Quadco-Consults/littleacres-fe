"use client";

import { useState } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Building2,
  Package,
  DollarSign,
  Settings as SettingsIcon,
  User,
  Database,
  Upload,
  Image as ImageIcon,
  CheckCircle2,
  AlertTriangle,
} from "lucide-react";
import { ImageUpload } from "@/components/ui/image-upload";

// Simple Toast Component
function Toast({
  message,
  type = "success",
  onClose,
}: {
  message: string;
  type?: "success" | "error";
  onClose: () => void;
}) {
  return (
    <div className="fixed bottom-4 right-4 z-50 animate-in slide-in-from-bottom-5 fade-in">
      <div
        className={`flex items-center gap-3 rounded-lg px-4 py-3 shadow-lg border ${
          type === "success"
            ? "bg-green-50 border-green-200 text-green-900"
            : "bg-red-50 border-red-200 text-red-900"
        }`}
      >
        {type === "success" ? (
          <CheckCircle2 className="h-5 w-5 text-green-600" />
        ) : (
          <AlertTriangle className="h-5 w-5 text-red-600" />
        )}
        <p className="text-sm font-medium">{message}</p>
        <button
          onClick={onClose}
          className="ml-2 text-sm opacity-70 hover:opacity-100"
        >
          ×
        </button>
      </div>
    </div>
  );
}

export default function SettingsPage() {
  // Toast state
  const [toast, setToast] = useState<{
    message: string;
    type: "success" | "error";
  } | null>(null);

  // Dialog state for confirmations
  const [showResetDialog, setShowResetDialog] = useState(false);

  // Farm Configuration State
  const [farmName, setFarmName] = useState("Little Acres Farm");
  const [farmAddress, setFarmAddress] = useState("Kuje, Abuja, Nigeria");
  const [farmPhone, setFarmPhone] = useState("+234 803 123 4567");
  const [farmEmail, setFarmEmail] = useState("info@littleacres.farm");
  const [farmLogo, setFarmLogo] = useState<string | null>(null);

  // Poultry Settings State
  const [feedBagWeight, setFeedBagWeight] = useState("25");
  const [layerEggWeight, setLayerEggWeight] = useState("60");
  const [broilerTargetWeight, setBroilerTargetWeight] = useState("2.5");
  const [mortalityThreshold, setMortalityThreshold] = useState("5");

  // Financial Settings State
  const [numberFormat, setNumberFormat] = useState("1,000.00");
  const [taxRate, setTaxRate] = useState("7.5");
  const [paymentTerms, setPaymentTerms] = useState("30");

  // System Settings State
  const [dateFormat, setDateFormat] = useState("DD-MMM-YYYY");
  const [firstDayOfWeek, setFirstDayOfWeek] = useState("Monday");

  // User Preferences State
  const [profilePicture, setProfilePicture] = useState<string | null>(null);
  const [refreshInterval, setRefreshInterval] = useState("30");
  const [emailLowStock, setEmailLowStock] = useState(true);
  const [emailOverdueVaccinations, setEmailOverdueVaccinations] =
    useState(true);
  const [emailHighMortality, setEmailHighMortality] = useState(true);
  const [smsLowStock, setSmsLowStock] = useState(false);
  const [smsOverdueVaccinations, setSmsOverdueVaccinations] = useState(false);
  const [smsHighMortality, setSmsHighMortality] = useState(true);

  const showToast = (message: string, type: "success" | "error" = "success") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const handleSaveFarmConfig = () => {
    showToast("Farm configuration saved successfully!");
  };

  const handleSavePoultrySettings = () => {
    showToast("Poultry settings saved successfully!");
  };

  const handleSaveFinancialSettings = () => {
    showToast("Financial settings saved successfully!");
  };

  const handleSaveSystemSettings = () => {
    showToast("System settings saved successfully!");
  };

  const handleSaveUserPreferences = () => {
    showToast("User preferences saved successfully!");
  };

  const handleExportData = () => {
    showToast("Data export started. You will receive a download link shortly.");
  };

  const handleImportData = () => {
    showToast("Import functionality will be available soon.", "error");
  };

  const handleBackupDatabase = () => {
    showToast("Database backup initiated. This may take a few minutes.");
  };

  const handleResetToDefaults = () => {
    // Reset all values to defaults
    setFeedBagWeight("25");
    setLayerEggWeight("60");
    setBroilerTargetWeight("2.5");
    setMortalityThreshold("5");
    setNumberFormat("1,000.00");
    setTaxRate("7.5");
    setPaymentTerms("30");
    setDateFormat("DD-MMM-YYYY");
    setFirstDayOfWeek("Monday");
    setRefreshInterval("30");
    setEmailLowStock(true);
    setEmailOverdueVaccinations(true);
    setEmailHighMortality(true);
    setSmsLowStock(false);
    setSmsOverdueVaccinations(false);
    setSmsHighMortality(true);
    setShowResetDialog(false);
    showToast("Settings reset to default values");
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-muted/10">
      <div className="p-4 lg:p-8 space-y-6 max-w-4xl mx-auto">
        {/* Header */}
        <div className="space-y-1">
          <h1 className="text-4xl font-bold tracking-tight">Settings</h1>
          <p className="text-muted-foreground text-base">
            Configure your farm management system preferences
          </p>
        </div>

        {/* Farm Configuration */}
        <Card className="border">
          <CardHeader>
            <div className="flex items-center gap-2">
              <div className="h-10 w-10 rounded-lg bg-[#1F7A3A]/10 flex items-center justify-center">
                <Building2 className="h-5 w-5 text-[#1F7A3A]" />
              </div>
              <div>
                <CardTitle className="text-lg">Farm Configuration</CardTitle>
                <CardDescription className="text-sm">
                  Basic farm information and branding
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="farm-name">Farm Name</Label>
              <Input
                id="farm-name"
                value={farmName}
                onChange={(e) => setFarmName(e.target.value)}
                placeholder="Enter farm name"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="farm-address">Farm Address</Label>
              <Input
                id="farm-address"
                value={farmAddress}
                onChange={(e) => setFarmAddress(e.target.value)}
                placeholder="Enter farm address"
              />
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="farm-phone">Phone Number</Label>
                <Input
                  id="farm-phone"
                  type="tel"
                  value={farmPhone}
                  onChange={(e) => setFarmPhone(e.target.value)}
                  placeholder="+234 XXX XXX XXXX"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="farm-email">Email Address</Label>
                <Input
                  id="farm-email"
                  type="email"
                  value={farmEmail}
                  onChange={(e) => setFarmEmail(e.target.value)}
                  placeholder="email@example.com"
                />
              </div>
            </div>
            <div className="space-y-2">
              <ImageUpload
                value={farmLogo || undefined}
                onChange={setFarmLogo}
                variant="square"
                label="Farm Logo"
                description="Upload your farm logo (appears on reports and invoices)"
                maxSizeMB={5}
              />
            </div>
            <Separator />
            <div className="flex justify-end">
              <Button onClick={handleSaveFarmConfig}>Save Changes</Button>
            </div>
          </CardContent>
        </Card>

        {/* Poultry Settings */}
        <Card className="border">
          <CardHeader>
            <div className="flex items-center gap-2">
              <div className="h-10 w-10 rounded-lg bg-amber-100 flex items-center justify-center">
                <Package className="h-5 w-5 text-amber-700" />
              </div>
              <div>
                <CardTitle className="text-lg">Poultry Settings</CardTitle>
                <CardDescription className="text-sm">
                  Default values for poultry operations
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="feed-bag-weight">
                  Default Feed Bag Weight (kg)
                </Label>
                <Input
                  id="feed-bag-weight"
                  type="number"
                  value={feedBagWeight}
                  onChange={(e) => setFeedBagWeight(e.target.value)}
                  placeholder="25"
                  min="1"
                  step="0.1"
                />
                <p className="text-xs text-muted-foreground">
                  Standard weight per bag of feed
                </p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="layer-egg-weight">
                  Default Layer Egg Weight (g)
                </Label>
                <Input
                  id="layer-egg-weight"
                  type="number"
                  value={layerEggWeight}
                  onChange={(e) => setLayerEggWeight(e.target.value)}
                  placeholder="60"
                  min="1"
                  step="1"
                />
                <p className="text-xs text-muted-foreground">
                  Average weight per egg
                </p>
              </div>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="broiler-target-weight">
                  Default Broiler Target Weight (kg)
                </Label>
                <Input
                  id="broiler-target-weight"
                  type="number"
                  value={broilerTargetWeight}
                  onChange={(e) => setBroilerTargetWeight(e.target.value)}
                  placeholder="2.5"
                  min="0.1"
                  step="0.1"
                />
                <p className="text-xs text-muted-foreground">
                  Target weight for market-ready broilers
                </p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="mortality-threshold">
                  Mortality Alert Threshold (%)
                </Label>
                <Input
                  id="mortality-threshold"
                  type="number"
                  value={mortalityThreshold}
                  onChange={(e) => setMortalityThreshold(e.target.value)}
                  placeholder="5"
                  min="0"
                  max="100"
                  step="0.1"
                />
                <p className="text-xs text-muted-foreground">
                  Alert when mortality exceeds this percentage
                </p>
              </div>
            </div>
            <Separator />
            <div className="flex justify-end">
              <Button onClick={handleSavePoultrySettings}>Save Changes</Button>
            </div>
          </CardContent>
        </Card>

        {/* Financial Settings */}
        <Card className="border">
          <CardHeader>
            <div className="flex items-center gap-2">
              <div className="h-10 w-10 rounded-lg bg-green-100 flex items-center justify-center">
                <DollarSign className="h-5 w-5 text-green-700" />
              </div>
              <div>
                <CardTitle className="text-lg">Financial Settings</CardTitle>
                <CardDescription className="text-sm">
                  Currency, formatting, and financial defaults
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="currency">Currency</Label>
                <Input
                  id="currency"
                  value="Nigerian Naira (₦)"
                  disabled
                  className="bg-muted"
                />
                <p className="text-xs text-muted-foreground">
                  Currency is fixed for Nigerian operations
                </p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="number-format">Number Format Preference</Label>
                <Select value={numberFormat} onValueChange={(v) => v !== null && setNumberFormat(v)}>
                  <SelectTrigger id="number-format">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="1,000.00">1,000.00 (comma)</SelectItem>
                    <SelectItem value="1.000,00">1.000,00 (period)</SelectItem>
                    <SelectItem value="1 000.00">1 000.00 (space)</SelectItem>
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground">
                  How numbers are displayed
                </p>
              </div>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="tax-rate">Tax Rate (%)</Label>
                <Input
                  id="tax-rate"
                  type="number"
                  value={taxRate}
                  onChange={(e) => setTaxRate(e.target.value)}
                  placeholder="7.5"
                  min="0"
                  max="100"
                  step="0.1"
                />
                <p className="text-xs text-muted-foreground">
                  Default VAT/tax percentage
                </p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="payment-terms">
                  Default Payment Terms (days)
                </Label>
                <Input
                  id="payment-terms"
                  type="number"
                  value={paymentTerms}
                  onChange={(e) => setPaymentTerms(e.target.value)}
                  placeholder="30"
                  min="0"
                  step="1"
                />
                <p className="text-xs text-muted-foreground">
                  Standard payment period for invoices
                </p>
              </div>
            </div>
            <Separator />
            <div className="flex justify-end">
              <Button onClick={handleSaveFinancialSettings}>
                Save Changes
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* System Settings */}
        <Card className="border">
          <CardHeader>
            <div className="flex items-center gap-2">
              <div className="h-10 w-10 rounded-lg bg-blue-100 flex items-center justify-center">
                <SettingsIcon className="h-5 w-5 text-blue-700" />
              </div>
              <div>
                <CardTitle className="text-lg">System Settings</CardTitle>
                <CardDescription className="text-sm">
                  Regional and display preferences
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="date-format">Date Format</Label>
                <Select value={dateFormat} onValueChange={(v) => v !== null && setDateFormat(v)}>
                  <SelectTrigger id="date-format">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="DD-MMM-YYYY">
                      DD-MMM-YYYY (09-May-2026)
                    </SelectItem>
                    <SelectItem value="MM/DD/YYYY">
                      MM/DD/YYYY (05/09/2026)
                    </SelectItem>
                    <SelectItem value="YYYY-MM-DD">
                      YYYY-MM-DD (2026-05-09)
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="timezone">Timezone</Label>
                <Input
                  id="timezone"
                  value="Africa/Lagos (WAT, UTC+1)"
                  disabled
                  className="bg-muted"
                />
                <p className="text-xs text-muted-foreground">
                  Timezone is fixed for Nigerian operations
                </p>
              </div>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="language">Language</Label>
                <Input
                  id="language"
                  value="English"
                  disabled
                  className="bg-muted"
                />
                <p className="text-xs text-muted-foreground">
                  Additional languages coming soon
                </p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="first-day-week">First Day of Week</Label>
                <Select
                  value={firstDayOfWeek}
                  onValueChange={(v) => v !== null && setFirstDayOfWeek(v)}
                >
                  <SelectTrigger id="first-day-week">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Monday">Monday</SelectItem>
                    <SelectItem value="Sunday">Sunday</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <Separator />
            <div className="flex justify-end">
              <Button onClick={handleSaveSystemSettings}>Save Changes</Button>
            </div>
          </CardContent>
        </Card>

        {/* User Preferences */}
        <Card className="border">
          <CardHeader>
            <div className="flex items-center gap-2">
              <div className="h-10 w-10 rounded-lg bg-purple-100 flex items-center justify-center">
                <User className="h-5 w-5 text-purple-700" />
              </div>
              <div>
                <CardTitle className="text-lg">User Preferences</CardTitle>
                <CardDescription className="text-sm">
                  Personalize your experience and notifications
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <ImageUpload
                value={profilePicture || undefined}
                onChange={setProfilePicture}
                variant="circle"
                label="Profile Picture"
                description="Upload your profile picture (visible to other users)"
                maxSizeMB={3}
              />
            </div>

            <Separator className="my-4" />

            <div className="space-y-2">
              <Label htmlFor="refresh-interval">
                Dashboard Refresh Interval (seconds)
              </Label>
              <Input
                id="refresh-interval"
                type="number"
                value={refreshInterval}
                onChange={(e) => setRefreshInterval(e.target.value)}
                placeholder="30"
                min="5"
                max="300"
                step="5"
              />
              <p className="text-xs text-muted-foreground">
                How often the dashboard updates automatically
              </p>
            </div>

            <Separator className="my-4" />

            <div className="space-y-3">
              <h4 className="text-sm font-medium">Email Notifications</h4>
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label htmlFor="email-low-stock">Low Stock Alerts</Label>
                  <p className="text-xs text-muted-foreground">
                    Get notified when feed or supplies are running low
                  </p>
                </div>
                <Switch
                  id="email-low-stock"
                  checked={emailLowStock}
                  onCheckedChange={setEmailLowStock}
                />
              </div>
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label htmlFor="email-overdue-vacc">
                    Overdue Vaccinations
                  </Label>
                  <p className="text-xs text-muted-foreground">
                    Alerts when vaccination schedules are overdue
                  </p>
                </div>
                <Switch
                  id="email-overdue-vacc"
                  checked={emailOverdueVaccinations}
                  onCheckedChange={setEmailOverdueVaccinations}
                />
              </div>
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label htmlFor="email-high-mortality">
                    High Mortality Alerts
                  </Label>
                  <p className="text-xs text-muted-foreground">
                    Notify when mortality exceeds threshold
                  </p>
                </div>
                <Switch
                  id="email-high-mortality"
                  checked={emailHighMortality}
                  onCheckedChange={setEmailHighMortality}
                />
              </div>
            </div>

            <Separator className="my-4" />

            <div className="space-y-3">
              <h4 className="text-sm font-medium">SMS Notifications</h4>
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label htmlFor="sms-low-stock">Low Stock Alerts</Label>
                  <p className="text-xs text-muted-foreground">
                    Get SMS when feed or supplies are running low
                  </p>
                </div>
                <Switch
                  id="sms-low-stock"
                  checked={smsLowStock}
                  onCheckedChange={setSmsLowStock}
                />
              </div>
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label htmlFor="sms-overdue-vacc">Overdue Vaccinations</Label>
                  <p className="text-xs text-muted-foreground">
                    SMS alerts for overdue vaccination schedules
                  </p>
                </div>
                <Switch
                  id="sms-overdue-vacc"
                  checked={smsOverdueVaccinations}
                  onCheckedChange={setSmsOverdueVaccinations}
                />
              </div>
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label htmlFor="sms-high-mortality">
                    High Mortality Alerts
                  </Label>
                  <p className="text-xs text-muted-foreground">
                    Urgent SMS when mortality exceeds threshold
                  </p>
                </div>
                <Switch
                  id="sms-high-mortality"
                  checked={smsHighMortality}
                  onCheckedChange={setSmsHighMortality}
                />
              </div>
            </div>

            <Separator />
            <div className="flex justify-end">
              <Button onClick={handleSaveUserPreferences}>Save Changes</Button>
            </div>
          </CardContent>
        </Card>

        {/* Data Management */}
        <Card className="border">
          <CardHeader>
            <div className="flex items-center gap-2">
              <div className="h-10 w-10 rounded-lg bg-indigo-100 flex items-center justify-center">
                <Database className="h-5 w-5 text-indigo-700" />
              </div>
              <div>
                <CardTitle className="text-lg">Data Management</CardTitle>
                <CardDescription className="text-sm">
                  Import, export, and manage your farm data
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center justify-between py-2">
              <div>
                <p className="font-medium text-sm">Export All Data</p>
                <p className="text-xs text-muted-foreground">
                  Download all farm records as CSV files
                </p>
              </div>
              <Button variant="outline" size="sm" onClick={handleExportData}>
                Export
              </Button>
            </div>
            <Separator />
            <div className="flex items-center justify-between py-2">
              <div>
                <p className="font-medium text-sm">Import Data</p>
                <p className="text-xs text-muted-foreground">
                  Upload data from CSV or Excel files
                </p>
              </div>
              <Button variant="outline" size="sm" onClick={handleImportData}>
                Import
              </Button>
            </div>
            <Separator />
            <div className="flex items-center justify-between py-2">
              <div>
                <p className="font-medium text-sm">Backup Database</p>
                <p className="text-xs text-muted-foreground">
                  Create a complete backup of your database
                </p>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={handleBackupDatabase}
              >
                Backup
              </Button>
            </div>
            <Separator />
            <div className="flex items-center justify-between py-2">
              <div>
                <p className="font-medium text-sm">Reset to Defaults</p>
                <p className="text-xs text-muted-foreground">
                  Restore all settings to their default values
                </p>
              </div>
              <Button
                variant="destructive"
                size="sm"
                onClick={() => setShowResetDialog(true)}
              >
                Reset
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Demo Notice */}
        <Card className="border-2 border-amber-200 bg-amber-50/50">
          <CardContent className="pt-6">
            <p className="text-sm text-amber-900">
              <strong>Demo Mode:</strong> Settings changes are simulated and
              will not persist. In production, all changes are saved to the
              database.
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Toast Notification */}
      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}

      {/* Reset Confirmation Dialog */}
      <Dialog open={showResetDialog} onOpenChange={setShowResetDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reset to Default Settings?</DialogTitle>
            <DialogDescription>
              This will restore all settings to their default values. Your farm
              data will not be affected. This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowResetDialog(false)}
            >
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleResetToDefaults}>
              Reset All Settings
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
