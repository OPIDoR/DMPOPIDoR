class RemoveConditionsTable < ActiveRecord::Migration[8.1]
  def change
    drop_table :conditions if table_exists?(:conditions)
  end
end
