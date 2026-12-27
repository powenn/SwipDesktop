-- A phone screen is small: open normal windows maximized, leave dialogs alone.
if get_window_type() == "WINDOW_TYPE_NORMAL"
   and get_class_instance_name() ~= "xfce4-appfinder"
   and get_class_instance_name() ~= "xfdesktop" then
  maximize()
end
