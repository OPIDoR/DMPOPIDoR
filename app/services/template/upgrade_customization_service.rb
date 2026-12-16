# frozen_string_literal: true

class Template
  # Service object to upgrade a customization Template with new changes from the original
  # funder Template. Remember: {updated_template} is a customization of funder Template.
  #
  # - Duplicate the init template (Duplication called {#@copy_of_original_customizations})
  #
  # - Create a new customisation of funder template (Customization called
  #   {#updated_template})
  #
  # - Take each phase on the {#updated_template} and iterate to find if there's a
  #   corresponding one in {#@copy_of_original_customizations}
  #   - Test for each of  corresponding phase in source
  #   - Copy over each of the modifiable sections from source to the target
  #     - Re-number the sections if necessary to keep the display order (number) the same
  #     - Copy each of the questions and annotations exactly
  #   - For each unmodifiable section, copy over any modifiable questions from target
  #
  # - Copy each of the modifiable sections from the {#@copy_of_original_customizations} to the
  #   {#updated_template}
  #
  class UpgradeCustomizationService
    # Exception raised when the Template is not a customization.
    class NotACustomizationError < StandardError
    end

    # Exception raised when no published funder Template can be found.
    class NoFunderTemplateError < StandardError
    end

    # Initialize a new instance and run the script
    #
    # template - The Template we're upgrading
    #
    # Returns {Template}
    def self.call(template)
      new(template).call
    end

    private_class_method :new

    # Initialize a new record
    #
    # template - The Template we're upgrading.
    #
    def initialize(template)
      @source_template = template

      @original_funder_template = Template.published(@source_template.customization_of).first

      args = { attributes: { version: @source_template.version + 1, published: false } }
      @copy_of_original_customizations = @source_template.deep_copy(**args)

      @updated_template = init_updated_template
    end

    # Run the script
    #
    # Returns {Template}
    # rubocop:disable-next Metrics/MethodLength
    def call
      Template.transaction do
        if @source_template.customization_of.blank?
          raise NotACustomizationError,
                _('upgrade_customization! requires a customised template')
        end
        if @original_funder_template.nil?
          raise NoFunderTemplateError,
                _('upgrade cannot be carried out since there is no published template of its current funder')
        end

        # Merges modifiable sections or questions from source into updated_template object
        @updated_template.phases.map do |funder_phase|
          # Search for the phase in the source template whose versionable_id matches the
          # customization_phase
          customized_phase = find_matching_record_in_collection(
            record: funder_phase,
            collection: @copy_of_original_customizations.phases
          )
          # a) If the Org's template ({@copy_of_original_customizations}) has the Phase...
          next unless customized_phase.present?

          # b) If the Org's template ({@copy_of_original_customizations}) doesn't have this Phase.
          #    This is not a problem, since {@copy_of_original_customizations} should have this
          #    Phase copied over from {#template_phase}.
          copy_modifiable_sections_for_phase(customized_phase, funder_phase)
          sort_sections_within_phase(funder_phase)
        end
        copy_custom_annotations_for_questions
      end
      @updated_template
    end

    private

    # Re-order {#sections} into the correct order.
    #
    # Returns Array of Sections
    # rubocop:disable Metrics/AbcSize, Metrics/MethodLength
    # rubocop:disable Metrics/CyclomaticComplexity, Metrics/PerceivedComplexity
    def sections_sort!(sections)
      if all_sections_unmodifiable? || all_sections_modifiable?
        sort_as_homogenous_group
      else
        # If there are duplicates in the #1 position
        if duplicate_number_values.include?(1)

          mod1 = sections.select { |section| section.modifiable? && section.number == 1 }

          # There should only be, if any, one prefixed modifiable Section
          prefix = mod1.shift

          # In the off-chance that there is more than one prefix Section, stick them
          # after the  unmodifiable block
          erratic = mod1

          # Collect the unmodifiable Section ids in the order the should be displayed
          unmodifiable = sections
                         .select(&:unmodifiable?)
                         .sort_by { |section| [section.number, section.id] }

          # Then any additional Sections that come after the main block...
          modifiable = sections
                       .select { |section| section.modifiable? && section.number > 1 }
                       .sort_by { |section| [section.number, section.id] }

          # Create one Array with all of the ids in the correct order.
          self.sections = [prefix] + unmodifiable + erratic + modifiable
        else
          prefix = sections.detect { |s| s.modifiable? && s.number == 1 }
          remaining_sections = sections - [prefix]
          unmodifiable = remaining_sections.select(&:unmodifiable?)
                                           .sort_by { |s| [s.number, s.id] }
          modifiable   = remaining_sections.select(&:modifiable?)
                                           .sort_by { |s| [s.number, s.id] }

          self.sections = [prefix] + unmodifiable + modifiable
        end
        sections.uniq.compact
      end
    end
    # rubocop:enable Metrics/AbcSize, Metrics/MethodLength
    # rubocop:enable Metrics/CyclomaticComplexity, Metrics/PerceivedComplexity

    def modifiable_values
      @modifiable_values ||= sections.map(&:modifiable?).uniq
    end

    def number_values_with_count
      @number_values_with_count ||= begin
        hash = Hash.new { |h, key| h[key] = 0 }
        sections.map(&:number).each { |number| hash[number] += 1 }
        hash
      end
    end

    def duplicate_number_values
      @duplicate_number_values ||= number_values_with_count.select do |_number, count|
        count > 1
      end.keys
    end

    def all_sections_unmodifiable?
      modifiable_values == [false]
    end

    def all_sections_modifiable?
      modifiable_values == [true]
    end

    def sort_as_homogenous_group
      sections.sort_by { |section| [section.number, section.id] }
    end

    # Creates a new customisation for the published template whose family_id {#template}
    # is a customization of
    #
    # Returns {Template}
    def init_updated_template
      args = {
        attributes: {
          version: @copy_of_original_customizations.version,
          published: @copy_of_original_customizations.published,
          family_id: @copy_of_original_customizations.family_id,
          customization_of: @copy_of_original_customizations.customization_of,
          org: @copy_of_original_customizations.org,
          visibility: Template.visibilities[:organisationally_visible],
          is_default: false
        }, modifiable: false, save: true
      }
      @updated_template = @original_funder_template&.deep_copy(**args)
    end

    # Find an item within collection that has the same versionable_id as record
    #
    # record      - The record we're searching for a match of
    # collection  - The collection of records we're searching in
    #
    # Returns Positionable
    #
    # Returns nil
    def find_matching_record_in_collection(record:, collection:)
      collection.detect { |item| item.versionable_id == record.versionable_id }
    end

    # Attach modifiable sections into the customization phase
    #
    # source_phase - A Phase to copy sections for.
    # target_phase - A Phase to copy Sections to.
    #
    # Returns Array of Sections
    def copy_modifiable_sections_for_phase(source_phase, target_phase)
      source_phase.sections.select(&:modifiable?).each do |section|
        if section.number.in?(target_phase.sections.pluck(:number))
          section.number = target_phase.sections.maximum(:number) + 1
        end
        target_phase.sections.append(section) or
          raise("Unable to add Section##{section.id} to Phase##{target_phase.id}")
      end
    end

    def copy_custom_annotations_for_questions
      @source_template.annotations.where(org: template_org).each do |custom_annotation|
        target_question = @updated_template.questions.find_by(
          versionable_id: custom_annotation.question.versionable_id
        )
        target_question.annotations << custom_annotation if target_question.present?
      end
    end

    def sort_sections_within_phase(phase)
      phase.sections = sections_sort!(*phase.sections)
    end

    def template_org
      @source_template.org
    end
  end
end
