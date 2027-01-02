using System.Runtime.InteropServices;

namespace GameBreak;

// Native COM UI Automation (UIAutomationCore) replacing managed WPF UIAutomationClient.
internal static class UiAutomation
{
    private const int TreeScopeDescendants = 0x4;
    private const int PropertyProcessId = 30002;
    private const int PropertyControlType = 30003;
    private const int PropertyClassName = 30012;
    private const int ControlTypeButton = 50000;
    private const int ControlTypeTabItem = 50019;
    private const int PatternInvoke = 10000;
    private const int PatternSelectionItem = 10010;

    private static readonly Guid ClsidCUIAutomation = new("ff48dba4-60ef-4201-aa87-54103eef594e");
    private static readonly Lazy<IUIAutomation> Instance = new(() =>
    {
        var type = Type.GetTypeFromCLSID(ClsidCUIAutomation, throwOnError: true)!;
        return (IUIAutomation)Activator.CreateInstance(type)!;
    });

    internal static IUIAutomation Core => Instance.Value;

    public static bool TryFocus(nint target, int expectedPid, bool trySelectedEdgeTab, CancellationToken ct)
    {
        var uia = Core;
        IUIAutomationElement? element = null;
        try
        {
            element = uia.ElementFromHandle(target);
            if (element == null || element.CurrentProcessId != expectedPid || ct.IsCancellationRequested)
                return false;

            if (trySelectedEdgeTab)
            {
                foreach (var tab in GetEdgeTabs(element, expectedPid))
                {
                    try
                    {
                        if (ct.IsCancellationRequested) break;
                        if (IsSelected(tab))
                        {
                            tab.SetFocus();
                            break;
                        }
                    }
                    finally { Release(tab); }
                }
            }

            if (!ct.IsCancellationRequested)
            {
                element.SetFocus();
                return true;
            }
            return false;
        }
        finally { Release(element); }
    }

    public static List<UiElement> FindEdgeTabs(nint handle)
    {
        var result = new List<UiElement>();
        IUIAutomationElement? root = null;
        try
        {
            root = Core.ElementFromHandle(handle);
            if (root == null) return result;
            int pid = root.CurrentProcessId;
            foreach (var raw in GetEdgeTabs(root, pid))
                result.Add(new UiElement(raw));
            return result;
        }
        finally { Release(root); }
    }

    public static List<UiElement> FindButtons(IUIAutomationElement parent)
    {
        var result = new List<UiElement>();
        IUIAutomationCondition? cond = null;
        IUIAutomationElementArray? array = null;
        try
        {
            cond = Core.CreatePropertyCondition(PropertyControlType, ControlTypeButton);
            array = parent.FindAll(TreeScopeDescendants, cond);
            if (array == null) return result;
            int count = array.Length;
            for (int i = 0; i < count; i++)
            {
                var item = array.GetElement(i);
                if (item != null) result.Add(new UiElement(item));
            }
            return result;
        }
        finally
        {
            Release(array);
            Release(cond);
        }
    }

    public static bool TryInvoke(IUIAutomationElement element)
    {
        object? raw = null;
        try
        {
            raw = element.GetCurrentPattern(PatternInvoke);
            if (raw is IUIAutomationInvokePattern invoke)
            {
                invoke.Invoke();
                return true;
            }
            return false;
        }
        finally { Release(raw); }
    }

    public static bool IsSelected(IUIAutomationElement element)
    {
        object? raw = null;
        try
        {
            raw = element.GetCurrentPattern(PatternSelectionItem);
            return raw is IUIAutomationSelectionItemPattern sel && sel.CurrentIsSelected;
        }
        finally { Release(raw); }
    }

    private static List<IUIAutomationElement> GetEdgeTabs(IUIAutomationElement root, int pid)
    {
        var result = new List<IUIAutomationElement>();
        IUIAutomationCondition? cType = null, cClass = null, cPid = null, c1 = null, cAll = null;
        IUIAutomationElementArray? array = null;
        try
        {
            var uia = Core;
            // Edge also exposes in-page ARIA tabs under the browser process ID.
            cType = uia.CreatePropertyCondition(PropertyControlType, ControlTypeTabItem);
            cClass = uia.CreatePropertyCondition(PropertyClassName, "EdgeTab");
            cPid = uia.CreatePropertyCondition(PropertyProcessId, pid);
            c1 = uia.CreateAndCondition(cType, cClass);
            cAll = uia.CreateAndCondition(c1, cPid);
            array = root.FindAll(TreeScopeDescendants, cAll);
            if (array == null) return result;
            int count = array.Length;
            for (int i = 0; i < count; i++)
            {
                var item = array.GetElement(i);
                if (item != null) result.Add(item);
            }
            return result;
        }
        finally
        {
            Release(array);
            Release(cAll);
            Release(c1);
            Release(cPid);
            Release(cClass);
            Release(cType);
        }
    }

    internal static void Release(object? comObject)
    {
        if (comObject != null && Marshal.IsComObject(comObject))
        {
            try { Marshal.ReleaseComObject(comObject); } catch { }
        }
    }

    internal sealed class UiElement(IUIAutomationElement raw) : IDisposable
    {
        private IUIAutomationElement? element = raw;

        public IUIAutomationElement Raw => element ?? throw new ObjectDisposedException(nameof(UiElement));
        public string Name => Raw.CurrentName ?? "";
        public int[] GetRuntimeId() => Raw.GetRuntimeId() ?? [];
        public List<UiElement> FindButtons() => UiAutomation.FindButtons(Raw);
        public bool TryInvoke() => UiAutomation.TryInvoke(Raw);

        public void Dispose()
        {
            var e = Interlocked.Exchange(ref element, null);
            Release(e);
        }
    }

    [ComImport, Guid("352ffba8-0973-437c-a61f-f64cafd81df9"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    internal interface IUIAutomationCondition { }

    [ComImport, Guid("14314595-b4bc-4055-95f2-58f2e42c9855"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    internal interface IUIAutomationElementArray
    {
        int Length { get; }
        IUIAutomationElement? GetElement(int index);
    }

    [ComImport, Guid("fb377fbe-8ea6-46d5-9c73-6499642d3059"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    internal interface IUIAutomationInvokePattern
    {
        void Invoke();
    }

    [ComImport, Guid("a8efa66a-0fda-421a-9194-38021f3578ea"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    internal interface IUIAutomationSelectionItemPattern
    {
        void _Slot0();
        void _Slot1();
        void _Slot2();
        bool CurrentIsSelected { [return: MarshalAs(UnmanagedType.Bool)] get; }
    }

    [ComImport, Guid("d22108aa-8ac5-49a5-837b-37bbb3d7591e"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    internal interface IUIAutomationElement
    {
        void SetFocus(); // 0
        [return: MarshalAs(UnmanagedType.SafeArray, SafeArraySubType = VarEnum.VT_I4)]
        int[]? GetRuntimeId(); // 1
        void _Slot2(); // 2: FindFirst
        IUIAutomationElementArray? FindAll(int scope, IUIAutomationCondition condition); // 3
        void _Slot4(); void _Slot5(); void _Slot6(); void _Slot7(); void _Slot8();
        void _Slot9(); void _Slot10(); void _Slot11(); void _Slot12();
        [return: MarshalAs(UnmanagedType.IUnknown)]
        object? GetCurrentPattern(int patternId); // 13
        void _Slot14(); void _Slot15(); void _Slot16();
        int CurrentProcessId { get; } // 17
        void _Slot18(); void _Slot19();
        string? CurrentName { [return: MarshalAs(UnmanagedType.BStr)] get; } // 20
    }

    [ComImport, Guid("30cbe57d-d9d0-452a-ab13-7ac5ac4825ee"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    internal interface IUIAutomation
    {
        void _Slot0(); void _Slot1(); void _Slot2();
        IUIAutomationElement? ElementFromHandle(nint hwnd); // 3
        void _Slot4(); void _Slot5(); void _Slot6(); void _Slot7(); void _Slot8();
        void _Slot9(); void _Slot10(); void _Slot11(); void _Slot12(); void _Slot13();
        void _Slot14(); void _Slot15(); void _Slot16(); void _Slot17(); void _Slot18();
        void _Slot19();
        IUIAutomationCondition CreatePropertyCondition(int propertyId, [MarshalAs(UnmanagedType.Struct)] object value); // 20
        void _Slot21();
        IUIAutomationCondition CreateAndCondition(IUIAutomationCondition condition1, IUIAutomationCondition condition2); // 22
    }
}
