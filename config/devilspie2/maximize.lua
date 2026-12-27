-- A phone screen is small: open normal windows maximized, leave dialogs alone.
if get_window_type() == "WINDOW_TYPE_NORMAL"
   and get_class_instance_name() ~= "xfce4-appfinder"
   and get_class_instance_name() ~= "xfdesktop" then
  -- First set a size that fits the screen, for when the window is restored later.
  -- A window that opens maximized hides its real size, so it always gets one.
  local sw, sh = get_screen_geometry()
  local _, _, w, h = get_window_geometry()
  local maxw, maxh = math.floor(sw * 0.92), math.floor(sh * 0.7)
  local hidden = get_window_is_maximized()
  if hidden then unmaximize() end
  if hidden or w > maxw or h > maxh then
    w, h = math.min(w, maxw), math.min(h, maxh)
    set_window_geometry(math.floor((sw - w) / 2), 60, w, h)
  end
  maximize()
end
